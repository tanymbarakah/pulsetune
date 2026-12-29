const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const optimizer = require('./optimizer.cjs');

// Curated safe non-essential Windows Services
const CURATED_SERVICES = [
  { name: 'DiagTrack', label: 'Connected User Experiences & Telemetry', desc: 'Collects and sends Windows diagnostic & usage telemetry to Microsoft.', safeMode: 'Disabled' },
  { name: 'dmwappushservice', label: 'WAP Push Message Routing', desc: 'Routes telemetry & push messages used by Windows diagnostics.', safeMode: 'Disabled' },
  { name: 'MapsBroker', label: 'Downloaded Maps Manager', desc: 'Background offline maps updater (unnecessary if you do not use Windows Maps app).', safeMode: 'Manual' },
  { name: 'Fax', label: 'Windows Fax Service', desc: 'Legacy fax sending/receiving support.', safeMode: 'Disabled' },
  { name: 'RetailDemo', label: 'Retail Demo Service', desc: 'Store display kiosk demo mode service (unused on personal PCs).', safeMode: 'Disabled' },
  { name: 'XblAuthManager', label: 'Xbox Live Auth Manager', desc: 'Xbox Live sign-in service (only needed for Xbox/Microsoft Store games).', safeMode: 'Manual' },
  { name: 'XblGameSave', label: 'Xbox Live Game Save', desc: 'Cloud sync for Xbox app game saves.', safeMode: 'Manual' },
  { name: 'XboxNetApiSvc', label: 'Xbox Live Networking Service', desc: 'Xbox Live multiplayer networking helper.', safeMode: 'Manual' },
  { name: 'SysMain', label: 'SysMain (Superfetch)', desc: 'Preloads frequent apps into RAM; optional on fast SSD systems.', safeMode: 'Manual' },
  { name: 'Spooler', label: 'Print Spooler', desc: 'Manages printers & print queues (disable only if you never print or print-to-PDF).', safeMode: 'Manual' }
];

// ============================================================
// 1. LIVE CPU/GPU USAGE, TEMPERATURES & NETWORK THROUGHPUT
// ============================================================
async function getLiveTelemetry() {
  const script = String.raw`
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$cpuLoad = if ($null -ne $cpu.LoadPercentage) { [int]$cpu.LoadPercentage } else { 0 }

# GPU Name & Utilization via Windows GPU Engine PerfCounters
$gpuInfo = Get-CimInstance Win32_VideoController | Sort-Object AdapterRAM -Descending | Select-Object -First 1
$gpuName = if ($gpuInfo) { "$($gpuInfo.Name)".Trim() } else { "GPU" }
$gpuLoad = 0
try {
  $samples = (Get-Counter '\GPU Engine(*engtype_3D)\Utilization Percentage' -ErrorAction SilentlyContinue).CounterSamples
  if (-not $samples) {
    $samples = (Get-Counter '\GPU Engine(*)\Utilization Percentage' -ErrorAction SilentlyContinue).CounterSamples
  }
  if ($samples) {
    $sum = ($samples | Measure-Object CookedValue -Sum).Sum
    $gpuLoad = [math]::Round([math]::Min(100, [math]::Max(0, $sum)), 1)
  }
} catch {}

# CPU & GPU Temperature probing (NVIDIA SMI -> Libre/OpenHardwareMonitor WMI -> ACPI ThermalZone -> ThermalZone PerfCounter)
$cpuTempC = $null
$gpuTempC = $null
$tempSource = ""
$cpuTempSource = ""
$cpuTempNeedsAdmin = $false

# 1) AMD Radeon GPU Temperature & Activity via native atiadlxx.dll (works without Admin!)
if (Test-Path 'C:\Windows\System32\atiadlxx.dll') {
  try {
    Add-Type @"
using System;
using System.Runtime.InteropServices;
public class PulseAmdAdl {
    [UnmanagedFunctionPointer(CallingConvention.StdCall)]
    public delegate IntPtr ADL_MAIN_MALLOC_CALLBACK(int size);
    [StructLayout(LayoutKind.Sequential)]
    public struct ADLTemperature { public int Size; public int Temperature; }
    [StructLayout(LayoutKind.Sequential)]
    public struct ADLPMActivity {
        public int Size; public int EngineClock; public int MemoryClock; public int Vddc;
        public int ActivityPercent; public int CurrentPerformanceLevel; public int CurrentBusSpeed;
        public int CurrentBusLanes; public int MaximumBusLanes; public int Reserved;
    }
    [DllImport("atiadlxx.dll", CallingConvention = CallingConvention.Cdecl)]
    public static extern int ADL_Main_Control_Create(ADL_MAIN_MALLOC_CALLBACK cb, int enumConnected);
    [DllImport("atiadlxx.dll", CallingConvention = CallingConvention.Cdecl)]
    public static extern int ADL_Main_Control_Destroy();
    [DllImport("atiadlxx.dll", CallingConvention = CallingConvention.Cdecl)]
    public static extern int ADL_Adapter_NumberOfAdapters_Get(ref int num);
    [DllImport("atiadlxx.dll", CallingConvention = CallingConvention.Cdecl)]
    public static extern int ADL_Overdrive5_Temperature_Get(int idx, int tIdx, ref ADLTemperature temp);
    [DllImport("atiadlxx.dll", CallingConvention = CallingConvention.Cdecl)]
    public static extern int ADL_Overdrive5_CurrentActivity_Get(int idx, ref ADLPMActivity act);
    private static IntPtr Alloc(int sz) { return Marshal.AllocHGlobal(sz); }
    public static string Read() {
        ADL_MAIN_MALLOC_CALLBACK cb = new ADL_MAIN_MALLOC_CALLBACK(Alloc);
        if (ADL_Main_Control_Create(cb, 1) != 0) return "";
        try {
            int count = 0; ADL_Adapter_NumberOfAdapters_Get(ref count);
            for (int i = 0; i < count; i++) {
                var t = new ADLTemperature { Size = Marshal.SizeOf(typeof(ADLTemperature)) };
                var a = new ADLPMActivity { Size = Marshal.SizeOf(typeof(ADLPMActivity)) };
                if (ADL_Overdrive5_Temperature_Get(i, 0, ref t) == 0 && t.Temperature > 0) {
                    double c = Math.Round(t.Temperature / 1000.0, 1);
                    int act = (ADL_Overdrive5_CurrentActivity_Get(i, ref a) == 0) ? a.ActivityPercent : -1;
                    return c + "|" + act;
                }
            }
            return "";
        } finally { ADL_Main_Control_Destroy(); }
    }
}
"@ -ErrorAction SilentlyContinue
    $adlStr = [PulseAmdAdl]::Read()
    if ($adlStr -match '^([0-9.]+)\|(-?\d+)$') {
      $gpuTempC = [double]$matches[1]
      $adlAct = [int]$matches[2]
      if ($adlAct -ge 0 -and $gpuLoad -eq 0) { $gpuLoad = $adlAct }
      $tempSource = "AMD ADL"
    }
  } catch {}
}

# 2) NVIDIA GPU via nvidia-smi if present
$nvSmi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
if ($nvSmi) {
  try {
    $nvOut = & nvidia-smi --query-gpu=temperature.gpu,utilization.gpu --format=csv,noheader,nounits 2>$null | Select-Object -First 1
    if ($nvOut -match '(\d+)\s*,\s*(\d+)') {
      $gpuTempC = [int]$matches[1]
      $gpuLoad = [int]$matches[2]
      $tempSource = "NVML"
    }
  } catch {}
}

# 2) LibreHardwareMonitor / OpenHardwareMonitor WMI if user runs it
foreach ($ns in @('root/LibreHardwareMonitor', 'root/OpenHardwareMonitor')) {
  try {
    $sensors = Get-CimInstance -Namespace $ns -ClassName Sensor -ErrorAction SilentlyContinue | Where-Object { $_.SensorType -eq 'Temperature' }
    if ($sensors) {
      $cSens = $sensors | Where-Object { $_.Name -match 'CPU|Package|Tctl|Tdie|Core' } | Select-Object -First 1
      $gSens = $sensors | Where-Object { $_.Name -match 'GPU' } | Select-Object -First 1
      if ($cSens -and $cSens.Value -gt 0) { $cpuTempC = [math]::Round($cSens.Value, 1); $tempSource = "LHM" }
      if ($gSens -and $gSens.Value -gt 0) { $gpuTempC = [math]::Round($gSens.Value, 1); $tempSource = "LHM" }
      break
    }
  } catch {}
}

# 3) AMD Ryzen Master SDK Official CLI CPU Temperature (works when running as Administrator!)
$rmCli = 'C:\Program Files\AMD\RyzenMasterSDK\AMDRyzenMasterCLI\bin-prebuilt\AMDRyzenMasterCLI.exe'
$cpuTempNeedsAdmin = $false
if ($null -eq $cpuTempC -and (Test-Path $rmCli)) {
  $isAdm = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
  if ($isAdm) {
    try {
      $rmOut = (& $rmCli --api GetCurrentTemperature 2>&1) -join ' '
      if ($rmOut -match '([0-9]+(?:\.[0-9]+)?)\s*Celsius') {
        $c = [math]::Round([double]$matches[1], 1)
        if ($c -gt 0 -and $c -lt 125) {
          $cpuTempC = $c
          $cpuTempSource = "Ryzen Master"
        }
      }
    } catch {}
  } else {
    $cpuTempNeedsAdmin = $true
  }
}

# 4) Standard Windows ACPI / ThermalZone fallback
if ($null -eq $cpuTempC) {
  try {
    $tz = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($tz -and $tz.CurrentTemperature -gt 2000) {
      $c = [math]::Round(($tz.CurrentTemperature / 10.0) - 273.15, 1)
      if ($c -gt 0 -and $c -lt 125) { $cpuTempC = $c; if (-not $tempSource) { $tempSource = "ACPI" } }
    }
  } catch {}
}
if ($null -eq $cpuTempC) {
  try {
    $tzi = Get-CimInstance Win32_PerfFormattedData_Counters_ThermalZoneInformation -ErrorAction SilentlyContinue | Where-Object { $_.Temperature -gt 200 } | Select-Object -First 1
    if ($tzi) {
      $c = [math]::Round($tzi.Temperature - 273.15, 1)
      if ($c -gt 0 -and $c -lt 125) { $cpuTempC = $c; if (-not $tempSource) { $tempSource = "ThermalZone" } }
    }
  } catch {}
}

# For Integrated APU (e.g. AMD Ryzen Vega / Intel UHD), GPU die shares package thermal sensor when no dedicated GPU sensor exists
$isIntegrated = ($gpuName -match 'Radeon.*Vega|Radeon\(TM\) Graphics|Intel.*(UHD|HD|Iris)')
if ($null -eq $gpuTempC -and $null -ne $cpuTempC -and $isIntegrated) {
  $gpuTempC = $cpuTempC
}

# Live Network Speed (Bytes/sec across active adapters)
$netDownKB = 0
$netUpKB = 0
$adapterName = ""
try {
  $nics = Get-CimInstance Win32_PerfFormattedData_Tcpip_NetworkInterface -ErrorAction SilentlyContinue | Where-Object { $_.CurrentBandwidth -gt 0 }
  if ($nics) {
    $topNic = $nics | Sort-Object BytesTotalPersec -Descending | Select-Object -First 1
    $adapterName = "$($topNic.Name)"
    $netDownKB = [math]::Round(($nics | Measure-Object BytesReceivedPersec -Sum).Sum / 1KB, 1)
    $netUpKB = [math]::Round(($nics | Measure-Object BytesSentPersec -Sum).Sum / 1KB, 1)
  }
} catch {}

@{
  cpuLoad = $cpuLoad
  cpuTempC = $cpuTempC
  cpuTempSource = $cpuTempSource
  cpuTempNeedsAdmin = $cpuTempNeedsAdmin
  gpuName = $gpuName
  gpuLoad = $gpuLoad
  gpuTempC = $gpuTempC
  isIntegratedGpu = $isIntegrated
  tempSource = $tempSource
  netDownKB = $netDownKB
  netUpKB = $netUpKB
  adapterName = $adapterName
} | ConvertTo-Json -Compress
`;
  return optimizer.runPowerShellJson(script, 15000);
}

// ============================================================
// 2. VISUAL DISK SPACE ANALYZER (DRILL-DOWN FOLDER SIZES)
// ============================================================
function analyzeFolderSpace(targetDir) {
  const norm = String(targetDir || 'C:\\').trim();
  if (!fs.existsSync(norm)) throw new Error(`Path not found: ${norm}`);

  const measureDir = (dirPath, maxDirs = 2500) => {
    let bytes = 0;
    let files = 0;
    const stack = [dirPath];
    let visited = 0;
    while (stack.length > 0 && visited < maxDirs) {
      const cur = stack.pop();
      visited++;
      let ents;
      try { ents = fs.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) {
        if (e.isSymbolicLink()) continue;
        const full = path.join(cur, e.name);
        if (e.isDirectory()) {
          stack.push(full);
        } else if (e.isFile()) {
          try { bytes += fs.statSync(full).size; files++; } catch {}
        }
      }
    }
    return { bytes, files, truncated: visited >= maxDirs };
  };

  let entries = [];
  try {
    entries = fs.readdirSync(norm, { withFileTypes: true });
  } catch (err) {
    throw new Error(`Cannot read directory: ${err.message}`);
  }

  const items = [];
  let totalBytes = 0;
  const skipSystem = new Set(['$recycle.bin', 'system volume information']);

  for (const e of entries) {
    if (e.isSymbolicLink()) continue;
    if (skipSystem.has(e.name.toLowerCase())) continue;
    const full = path.join(norm, e.name);
    if (e.isDirectory()) {
      const st = measureDir(full);
      totalBytes += st.bytes;
      items.push({
        name: e.name,
        path: full,
        isDir: true,
        sizeMB: Number((st.bytes / (1024 * 1024)).toFixed(2)),
        files: st.files,
        truncated: st.truncated
      });
    } else if (e.isFile()) {
      try {
        const sz = fs.statSync(full).size;
        totalBytes += sz;
        items.push({
          name: e.name,
          path: full,
          isDir: false,
          sizeMB: Number((sz / (1024 * 1024)).toFixed(2)),
          files: 1,
          truncated: false
        });
      } catch {}
    }
  }

  items.sort((a, b) => b.sizeMB - a.sizeMB);
  const totalMB = Number((totalBytes / (1024 * 1024)).toFixed(2));
  const parentDir = path.dirname(norm);

  return {
    currentPath: norm,
    parentPath: parentDir !== norm ? parentDir : null,
    totalMB,
    items: items.slice(0, 60)
  };
}

// ============================================================
// 3. DUPLICATE FILE FINDER (SIZE-GROUPED + SHA-256 HASH)
// ============================================================
function hashFileSync(filePath) {
  const hash = crypto.createHash('sha256');
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.allocUnsafe(65536);
    let bytesRead;
    while ((bytesRead = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(bytesRead === buf.length ? buf : buf.subarray(0, bytesRead));
    }
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}

function scanDuplicateFiles(drives = ['D'], minSizeMB = 5) {
  const minBytes = Math.max(1, Number(minSizeMB) || 5) * 1024 * 1024;
  const skipDirs = new Set([
    'windows', 'program files', 'program files (x86)', 'programdata',
    '$recycle.bin', 'system volume information', 'node_modules', '.git',
    'appdata', 'recovery', 'msocache', 'winsxs'
  ]);

  const bySize = new Map();
  let scannedFiles = 0;

  for (const raw of drives) {
    const root = raw.includes('\\') ? raw : `${String(raw).replace(/[^A-Za-z]/g, '').toUpperCase()}:\\`;
    if (!fs.existsSync(root)) continue;
    const stack = [{ dir: root, depth: 0 }];
    while (stack.length > 0 && scannedFiles < 35000) {
      const { dir, depth } = stack.pop();
      if (depth > 6) continue;
      let ents;
      try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
      for (const e of ents) {
        if (e.isSymbolicLink()) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) {
          if (skipDirs.has(e.name.toLowerCase())) continue;
          stack.push({ dir: full, depth: depth + 1 });
        } else if (e.isFile()) {
          scannedFiles++;
          try {
            const st = fs.statSync(full);
            if (st.size >= minBytes && st.size <= 1500 * 1024 * 1024) {
              const arr = bySize.get(st.size) || [];
              arr.push({ path: full, name: e.name, size: st.size, modified: st.mtime.toISOString() });
              bySize.set(st.size, arr);
            }
          } catch {}
        }
      }
    }
  }

  const groups = [];
  let wastedBytes = 0;

  for (const [size, list] of bySize.entries()) {
    if (list.length < 2) continue;
    const byHash = new Map();
    for (const f of list) {
      try {
        const h = hashFileSync(f.path);
        const arr = byHash.get(h) || [];
        arr.push(f);
        byHash.set(h, arr);
      } catch {}
    }
    for (const [hash, files] of byHash.entries()) {
      if (files.length >= 2) {
        files.sort((a, b) => a.path.length - b.path.length);
        const sizeMB = Number((size / (1024 * 1024)).toFixed(2));
        wastedBytes += size * (files.length - 1);
        groups.push({
          hash: hash.slice(0, 12),
          sizeMB,
          files: files.map((f, idx) => ({
            path: f.path,
            name: f.name,
            modified: f.modified,
            isOriginal: idx === 0
          }))
        });
      }
    }
    if (groups.length >= 80) break;
  }

  groups.sort((a, b) => b.sizeMB * (b.files.length - 1) - a.sizeMB * (a.files.length - 1));
  return {
    groups,
    wastedMB: Number((wastedBytes / (1024 * 1024)).toFixed(2)),
    scannedFiles
  };
}

// ============================================================
// 4. EMPTY FOLDERS & BROKEN SHORTCUTS (.lnk) CLEANER
// ============================================================
async function scanEmptyAndShortcuts(drives = ['C', 'D']) {
  const skipDirs = new Set([
    'windows', 'program files', 'program files (x86)', 'programdata',
    '$recycle.bin', 'system volume information', 'node_modules', '.git',
    'appdata', 'recovery', 'msocache', 'perflogs', 'inetpub', 'users'
  ]);

  const emptyFolders = [];
  for (const raw of drives) {
    const letter = String(raw).replace(/[^A-Za-z]/g, '').toUpperCase();
    if (!letter) continue;
    const root = `${letter}:\\`;
    if (!fs.existsSync(root)) continue;

    const stack = [{ dir: root, depth: 0 }];
    while (stack.length > 0 && emptyFolders.length < 150) {
      const { dir, depth } = stack.pop();
      if (depth > 4) continue;
      let ents;
      try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
      if (depth >= 1 && ents.length === 0) {
        emptyFolders.push({ path: dir, drive: letter });
        continue;
      }
      for (const e of ents) {
        if (e.isSymbolicLink() || !e.isDirectory()) continue;
        if (skipDirs.has(e.name.toLowerCase())) continue;
        stack.push({ dir: path.join(dir, e.name), depth: depth + 1 });
      }
    }
  }

  // Scan Desktop & Start Menu for broken .lnk shortcuts
  let brokenShortcuts = [];
  try {
    const res = await optimizer.runPowerShellJson(String.raw`
$wsh = New-Object -ComObject WScript.Shell
$dirs = @(
  "$env:USERPROFILE\Desktop",
  "$env:APPDATA\Microsoft\Windows\Start Menu\Programs",
  "C:\ProgramData\Microsoft\Windows\Start Menu\Programs"
)
$broken = @()
foreach ($d in $dirs) {
  if (-not (Test-Path $d)) { continue }
  Get-ChildItem -Path $d -Filter '*.lnk' -Recurse -ErrorAction SilentlyContinue | ForEach-Object {
    try {
      $sc = $wsh.CreateShortcut($_.FullName)
      $t = "$($sc.TargetPath)".Trim()
      if ($t -and ($t -match '^[A-Za-z]:\\') -and -not (Test-Path $t)) {
        $broken += @{ path = $_.FullName; name = $_.Name; missingTarget = $t }
      }
    } catch {}
  }
}
@{ broken = @($broken) } | ConvertTo-Json -Depth 4 -Compress
`, 20000);
    brokenShortcuts = Array.isArray(res.broken) ? res.broken : [];
  } catch {}

  return { emptyFolders, brokenShortcuts };
}

function deleteEmptyAndShortcuts(folderPaths = [], shortcutPaths = []) {
  let removedFolders = 0;
  let removedShortcuts = 0;
  for (const fp of folderPaths) {
    try {
      if (fs.existsSync(fp) && fs.readdirSync(fp).length === 0) {
        fs.rmdirSync(fp);
        removedFolders++;
      }
    } catch {}
  }
  for (const sp of shortcutPaths) {
    try {
      if (sp.toLowerCase().endsWith('.lnk') && fs.existsSync(sp)) {
        fs.unlinkSync(sp);
        removedShortcuts++;
      }
    } catch {}
  }
  return { removedFolders, removedShortcuts };
}

// ============================================================
// 5. WINDOWS SERVICES OPTIMIZER (SAFE CURATED LIST)
// ============================================================
async function listCuratedServices() {
  const namesJson = JSON.stringify(CURATED_SERVICES.map((s) => s.name)).replace(/'/g, "''");
  const ps = String.raw`
$names = '__NAMES__' | ConvertFrom-Json
$out = @()
foreach ($n in $names) {
  $svc = Get-CimInstance Win32_Service -Filter "Name='$n'" -ErrorAction SilentlyContinue
  if ($svc) {
    $out += @{
      name = $svc.Name
      displayName = $svc.DisplayName
      state = $svc.State
      startMode = $svc.StartMode
    }
  }
}
@{ services = @($out) } | ConvertTo-Json -Depth 4 -Compress
`.replace('__NAMES__', namesJson);

  const data = await optimizer.runPowerShellJson(ps, 20000);
  const foundMap = new Map((data.services || []).map((s) => [s.name.toLowerCase(), s]));

  return {
    services: CURATED_SERVICES.map((meta) => {
      const live = foundMap.get(meta.name.toLowerCase());
      return {
        ...meta,
        installed: Boolean(live),
        displayName: live?.displayName || meta.label,
        state: live?.state || 'Not Installed',
        startMode: live?.startMode || 'Unknown'
      };
    }).filter((s) => s.installed)
  };
}

async function setServiceMode(serviceName, mode) {
  const allowed = CURATED_SERVICES.find((s) => s.name.toLowerCase() === String(serviceName).toLowerCase());
  if (!allowed) throw new Error('Service is not in the safe curated optimizer list.');
  if (!['Disabled', 'Manual', 'Automatic'].includes(mode)) throw new Error('Invalid startup mode.');

  const ps = String.raw`
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  @{ ok = $false; requiresAdmin = $true; message = 'Administrator mode is required to modify Windows Services.' } | ConvertTo-Json -Compress
  exit 0
}
try {
  Set-Service -Name '__SVC__' -StartupType __MODE__ -ErrorAction Stop
  if ('__MODE__' -eq 'Disabled') {
    Stop-Service -Name '__SVC__' -Force -ErrorAction SilentlyContinue
  }
  @{ ok = $true; message = "Service '__SVC__' set to __MODE__." } | ConvertTo-Json -Compress
} catch {
  @{ ok = $false; message = $_.Exception.Message } | ConvertTo-Json -Compress
}
`.replace(/__SVC__/g, allowed.name).replace(/__MODE__/g, mode);

  return optimizer.runPowerShellJson(ps, 20000);
}

// ============================================================
// 6. WINDOWS STORE (APPX / UWP) BLOATWARE REMOVER
// ============================================================
async function listAppxApps() {
  const ps = String.raw`
$skip = 'Microsoft.WindowsStore|Microsoft.DesktopAppInstaller|Microsoft.UI\.|Microsoft.VCLibs|Microsoft.NET|Microsoft.Services|Microsoft.Windows.Shell|Microsoft.AAD|Microsoft.AccountsControl|Microsoft.SecHealthUI|Microsoft.WindowsTerminal|Microsoft.ScreenSketch|Microsoft.Paint|Microsoft.WindowsCalculator|Microsoft.WindowsNotepad|Microsoft.WebpImageExtension|Microsoft.HEIFImageExtension|Microsoft.VP9VideoExtensions|Microsoft.AV1VideoExtension|Microsoft.RawImageExtension|Microsoft.StorePurchaseApp|Windows\.|NVIDIACorp|AdvancedMicroDevices|Realtek'
$pkgs = Get-AppxPackage -ErrorAction SilentlyContinue | Where-Object {
  (-not $_.IsFramework) -and (-not $_.NonRemovable) -and ($_.SignatureKind -eq 'Store' -or $_.Name -match 'Clipchamp|Bing|Solitaire|Xbox|Zune|Todos|People|OneNote|Teams|FeedbackHub|GetHelp|Getstarted|YourPhone|SoundRecorder|Alarms|Maps|News|Weather|Skype|Spotify|TikTok|Instagram|Facebook|LinkedIn|Disney|PrimeVideo') -and ($_.Name -notmatch $skip)
} | Sort-Object Name | ForEach-Object {
  @{
    name = $_.Name
    packageFullName = $_.PackageFullName
    publisher = $_.Publisher
    version = "$($_.Version)"
  }
}
@{ apps = @($pkgs) } | ConvertTo-Json -Depth 4 -Compress
`;
  const data = await optimizer.runPowerShellJson(ps, 25000);
  return { apps: Array.isArray(data.apps) ? data.apps : [] };
}

async function removeAppxApp(packageFullName) {
  const safe = String(packageFullName || '').replace(/'/g, "''");
  if (!safe || safe.length < 5) throw new Error('Invalid AppX package name');
  const ps = String.raw`
try {
  Remove-AppxPackage -Package '__PKG__' -ErrorAction Stop
  @{ ok = $true; message = 'Removed Microsoft Store app successfully.' } | ConvertTo-Json -Compress
} catch {
  @{ ok = $false; message = $_.Exception.Message } | ConvertTo-Json -Compress
}
`.replace('__PKG__', safe);
  return optimizer.runPowerShellJson(ps, 45000);
}

// ============================================================
// 7. WINDOWS 11 PRIVACY & TELEMETRY SHIELD
// ============================================================
async function getPrivacySettings() {
  const ps = String.raw`
$adId = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\AdvertisingInfo' -Name Enabled -ErrorAction SilentlyContinue).Enabled
$tailored = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Privacy' -Name TailoredExperiencesWithDiagnosticDataEnabled -ErrorAction SilentlyContinue).TailoredExperiencesWithDiagnosticDataEnabled
$bingSearch = (Get-ItemProperty 'HKCU:\Software\Policies\Microsoft\Windows\Explorer' -Name DisableSearchBoxSuggestions -ErrorAction SilentlyContinue).DisableSearchBoxSuggestions
$actHist = (Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\System' -Name EnableActivityFeed -ErrorAction SilentlyContinue).EnableActivityFeed
$telemetry = (Get-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\DataCollection' -Name AllowTelemetry -ErrorAction SilentlyContinue).AllowTelemetry
$feedback = (Get-ItemProperty 'HKCU:\Software\Microsoft\Siuf\Rules' -Name NumberOfSIUFInPeriod -ErrorAction SilentlyContinue).NumberOfSIUFInPeriod

@{
  adIdDisabled = ($adId -eq 0)
  tailoredDisabled = ($tailored -eq 0)
  bingSearchDisabled = ($bingSearch -eq 1)
  feedbackDisabled = ($feedback -eq 0)
  activityHistoryDisabled = ($actHist -eq 0)
  telemetryMinimized = ($telemetry -eq 0 -or $telemetry -eq 1)
} | ConvertTo-Json -Compress
`;
  return optimizer.runPowerShellJson(ps, 15000);
}

async function setPrivacySetting(key, enableHardening) {
  const h = Boolean(enableHardening);
  const psMap = {
    adIdDisabled: `New-Item -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo' -Force | Out-Null; Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\AdvertisingInfo' -Name Enabled -Value ${h ? 0 : 1} -Type DWord`,
    tailoredDisabled: `New-Item -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Privacy' -Force | Out-Null; Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Privacy' -Name TailoredExperiencesWithDiagnosticDataEnabled -Value ${h ? 0 : 1} -Type DWord`,
    bingSearchDisabled: `New-Item -Path 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Force | Out-Null; Set-ItemProperty -Path 'HKCU:\\Software\\Policies\\Microsoft\\Windows\\Explorer' -Name DisableSearchBoxSuggestions -Value ${h ? 1 : 0} -Type DWord`,
    feedbackDisabled: `New-Item -Path 'HKCU:\\Software\\Microsoft\\Siuf\\Rules' -Force | Out-Null; Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Siuf\\Rules' -Name NumberOfSIUFInPeriod -Value ${h ? 0 : 1} -Type DWord`,
    activityHistoryDisabled: `New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' -Force | Out-Null; Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' -Name EnableActivityFeed -Value ${h ? 0 : 1} -Type DWord; Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\System' -Name PublishUserActivities -Value ${h ? 0 : 1} -Type DWord`,
    telemetryMinimized: `New-Item -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Force | Out-Null; Set-ItemProperty -Path 'HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows\\DataCollection' -Name AllowTelemetry -Value ${h ? 0 : 3} -Type DWord`
  };
  if (!psMap[key]) throw new Error(`Unknown privacy setting: ${key}`);
  const ps = `
try {
  ${psMap[key]}
  @{ ok = $true } | ConvertTo-Json -Compress
} catch {
  @{ ok = $false; requiresAdmin = ($_.Exception.Message -match 'denied|not allowed|security'); message = $_.Exception.Message } | ConvertTo-Json -Compress
}
`;
  return optimizer.runPowerShellJson(ps, 15000);
}

// ============================================================
// 8. RIGHT-CLICK CONTEXT MENU SHELL EXTENSION MANAGER
// ============================================================
async function listContextMenuHandlers() {
  const ps = String.raw`
$roots = @(
  @{ Path = 'Registry::HKEY_CLASSES_ROOT\Directory\Background\shellex\ContextMenuHandlers'; Scope = 'Desktop / Folder Background' },
  @{ Path = 'Registry::HKEY_CLASSES_ROOT\Directory\shellex\ContextMenuHandlers'; Scope = 'Folders' },
  @{ Path = 'Registry::HKEY_CLASSES_ROOT\*\shellex\ContextMenuHandlers'; Scope = 'All Files' }
)
$coreSkip = @('New','Sharing','WorkFolders','Open With','Open With EncryptionMenu','CopyAsPathMenu','ModernSharing','PintoStartScreen','Offline Files','EncryptionMenu')
$items = @()
foreach ($r in $roots) {
  Get-ChildItem -Path $r.Path -ErrorAction SilentlyContinue | ForEach-Object {
    $n = $_.PSChildName.Trim()
    if (-not $n -or ($coreSkip -contains $n)) { return }
    $val = "$((Get-ItemProperty -Path $_.PSPath -ErrorAction SilentlyContinue).'(default)')".Trim()
    if (-not $val) { return }
    $disabled = $val.StartsWith('--')
    $items += @{
      id = "$($r.Path)\$($_.PSChildName)"
      name = $n
      scope = $r.Scope
      clsid = $val
      enabled = (-not $disabled)
    }
  }
}
@{ items = @($items) } | ConvertTo-Json -Depth 4 -Compress
`;
  const data = await optimizer.runPowerShellJson(ps, 15000);
  return { items: Array.isArray(data.items) ? data.items : [] };
}

async function toggleContextMenuHandler(regPath, enable) {
  const safePath = String(regPath || '').replace(/'/g, "''");
  if (!safePath.toLowerCase().includes('\\shellex\\contextmenuhandlers\\')) {
    throw new Error('Invalid context menu handler path');
  }
  const ps = String.raw`
try {
  $cur = "$((Get-ItemProperty -Path '__PATH__' -ErrorAction Stop).'(default)')".Trim()
  $newVal = if (__EN__) { $cur -replace '^--+', '' } else { if ($cur.StartsWith('--')) { $cur } else { "--$cur" } }
  Set-ItemProperty -Path '__PATH__' -Name '(Default)' -Value $newVal -ErrorAction Stop
  @{ ok = $true; enabled = __EN__ } | ConvertTo-Json -Compress
} catch {
  @{ ok = $false; requiresAdmin = $true; message = $_.Exception.Message } | ConvertTo-Json -Compress
}
`.replace(/__PATH__/g, safePath).replace(/__EN__/g, enable ? '$true' : '$false');
  return optimizer.runPowerShellJson(ps, 15000);
}

// ============================================================
// 9. NETWORK TOOLKIT (DNS SWITCHER, PING TEST, WINSOCK RESET)
// ============================================================
async function getNetworkStatus() {
  const ps = String.raw`
$adapters = Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Status -eq 'Up' } | ForEach-Object {
  $dns = (Get-DnsClientServerAddress -InterfaceIndex $_.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue).ServerAddresses
  $ip = (Get-NetIPAddress -InterfaceIndex $_.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | Select-Object -First 1).IPAddress
  @{
    name = $_.Name
    description = $_.InterfaceDescription
    ifIndex = [int]$_.ifIndex
    linkSpeed = $_.LinkSpeed
    ip = "$ip"
    dns = @($dns)
  }
}
@{ adapters = @($adapters) } | ConvertTo-Json -Depth 4 -Compress
`;
  const data = await optimizer.runPowerShellJson(ps, 15000);
  return { adapters: Array.isArray(data.adapters) ? data.adapters : [] };
}

async function setAdapterDns(ifIndex, preset) {
  const idx = parseInt(ifIndex, 10);
  if (!Number.isInteger(idx) || idx <= 0) throw new Error('Invalid network interface');
  const presets = {
    dhcp: null,
    cloudflare: ['1.1.1.1', '1.0.0.1'],
    google: ['8.8.8.8', '8.8.4.4'],
    adguard: ['94.140.14.14', '94.140.15.15'],
    quad9: ['9.9.9.9', '149.112.112.112']
  };
  if (!(preset in presets)) throw new Error('Unknown DNS preset');
  const servers = presets[preset];
  const cmd = servers
    ? `Set-DnsClientServerAddress -InterfaceIndex ${idx} -ServerAddresses @('${servers.join("','")}') -ErrorAction Stop`
    : `Set-DnsClientServerAddress -InterfaceIndex ${idx} -ResetServerAddresses -ErrorAction Stop`;

  const ps = `
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  @{ ok = $false; requiresAdmin = $true; message = 'Administrator mode is required to change Windows DNS settings.' } | ConvertTo-Json -Compress
  exit 0
}
try {
  ${cmd}
  ipconfig /flushdns | Out-Null
  @{ ok = $true; message = 'DNS updated and DNS cache flushed.' } | ConvertTo-Json -Compress
} catch {
  @{ ok = $false; message = $_.Exception.Message } | ConvertTo-Json -Compress
}
`;
  return optimizer.runPowerShellJson(ps, 20000);
}

async function runPingTest(host = '1.1.1.1') {
  const cleanHost = String(host || '1.1.1.1').replace(/[^a-zA-Z0-9.-]/g, '');
  if (!cleanHost) throw new Error('Invalid host');
  const ps = String.raw`
$res = Test-Connection -ComputerName '__HOST__' -Count 4 -ErrorAction SilentlyContinue
if (-not $res) {
  @{ ok = $false; host = '__HOST__'; message = 'Host unreachable or timed out.' } | ConvertTo-Json -Compress
} else {
  $times = @($res | ForEach-Object { [int]$_.ResponseTime })
  $avg = [math]::Round(($times | Measure-Object -Average).Average, 1)
  $min = ($times | Measure-Object -Minimum).Minimum
  $max = ($times | Measure-Object -Maximum).Maximum
  @{ ok = $true; host = '__HOST__'; avgMs = $avg; minMs = $min; maxMs = $max; samples = $times } | ConvertTo-Json -Compress
}
`.replace(/__HOST__/g, cleanHost);
  return optimizer.runPowerShellJson(ps, 20000);
}

async function resetNetworkStack() {
  const ps = String.raw`
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  @{ ok = $false; requiresAdmin = $true; output = 'Administrator privileges are required to reset Winsock / TCP-IP.' } | ConvertTo-Json -Compress
  exit 0
}
$out1 = ipconfig /flushdns | Out-String
$out2 = netsh winsock reset | Out-String
$out3 = netsh int ip reset | Out-String
$nl = [Environment]::NewLine
@{ ok = $true; output = ($out1 + $nl + $out2 + $nl + $out3).Trim() } | ConvertTo-Json -Compress
`;
  return optimizer.runPowerShellJson(ps, 30000);
}

// ============================================================
// 10. DETAILED HARDWARE, RAM SLOTS, SSD SMART & BATTERY HEALTH
// ============================================================
async function getHardwareDetails() {
  const ps = String.raw`
$board = Get-CimInstance Win32_BaseBoard | Select-Object -First 1
$bios = Get-CimInstance Win32_BIOS | Select-Object -First 1
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$gpus = @(Get-CimInstance Win32_VideoController | ForEach-Object {
  @{
    name = "$($_.Name)".Trim()
    driverVersion = "$($_.DriverVersion)"
    vramGB = if ($_.AdapterRAM -gt 0) { [math]::Round($_.AdapterRAM / 1GB, 2) } else { 0 }
    resolution = if ($_.CurrentHorizontalResolution) { "$($_.CurrentHorizontalResolution) x $($_.CurrentVerticalResolution) @ $($_.CurrentRefreshRate)Hz" } else { "" }
  }
})
$ramSticks = @(Get-CimInstance Win32_PhysicalMemory | ForEach-Object {
  @{
    slot = "$($_.DeviceLocator)"
    manufacturer = "$($_.Manufacturer)".Trim()
    capacityGB = [math]::Round($_.Capacity / 1GB, 1)
    speedMHz = [int]$_.Speed
    partNumber = "$($_.PartNumber)".Trim()
  }
})
$disks = @(Get-PhysicalDisk -ErrorAction SilentlyContinue | ForEach-Object {
  $rel = $_ | Get-StorageReliabilityCounter -ErrorAction SilentlyContinue
  @{
    model = "$($_.FriendlyName)"
    mediaType = "$($_.MediaType)"
    busType = "$($_.BusType)"
    sizeGB = [math]::Round($_.Size / 1GB, 1)
    health = "$($_.HealthStatus)"
    temperatureC = if ($rel -and $rel.Temperature -gt 0) { [int]$rel.Temperature } else { $null }
    wearPercent = if ($rel -and $null -ne $rel.Wear) { [int]$rel.Wear } else { $null }
    powerOnHours = if ($rel -and $rel.PowerOnHours -gt 0) { [int]$rel.PowerOnHours } else { $null }
    readErrors = if ($rel -and $null -ne $rel.ReadErrorsTotal) { [int]$rel.ReadErrorsTotal } else { 0 }
  }
})
$bat = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
$battery = if ($bat) {
  @{
    present = $true
    chargePercent = [int]$bat.EstimatedChargeRemaining
    status = "$($bat.Status)"
    name = "$($bat.Name)"
  }
} else {
  @{ present = $false; chargePercent = 100; status = "Desktop AC Power"; name = "No Battery (Desktop PC)" }
}

@{
  motherboard = "$($board.Manufacturer) $($board.Product)".Trim()
  biosVersion = "$($bios.SMBIOSBIOSVersion) ($($bios.Manufacturer))".Trim()
  cpu = @{
    name = ($cpu.Name -replace '\s+', ' ').Trim()
    cores = [int]$cpu.NumberOfCores
    threads = [int]$cpu.NumberOfLogicalProcessors
    maxClockMHz = [int]$cpu.MaxClockSpeed
    socket = "$($cpu.SocketDesignation)"
  }
  gpus = $gpus
  ramSticks = $ramSticks
  disks = $disks
  battery = $battery
} | ConvertTo-Json -Depth 6 -Compress
`;
  return optimizer.runPowerShellJson(ps, 25000);
}

// ============================================================
// 11. ONE-CLICK FOCUS / GAME BOOST MODE (WITH ROLLBACK)
// ============================================================
async function toggleFocusBoost({ enable, previousPowerPlanGuid, customTargets = [], whitelist = [] }) {
  if (enable) {
    const ov = await optimizer.getSystemOverview();
    const prevGuid = ov.powerPlan.activeGuid;
    // Prefer Ultimate Performance -> High performance -> AMD Ryzen Balanced
    const boostPlan =
      ov.powerPlan.plans.find((p) => /ultimate performance/i.test(p.name)) ||
      ov.powerPlan.plans.find((p) => /high performance/i.test(p.name)) ||
      ov.powerPlan.plans.find((p) => /ryzen/i.test(p.name));

    let switchedPlan = ov.powerPlan.activeName;
    if (boostPlan && !boostPlan.active) {
      await optimizer.setPowerPlan(boostPlan.guid).catch(() => {});
      switchedPlan = boostPlan.name;
    }

    const scan = await optimizer.scanTasks(customTargets, whitelist);
    let killedCount = 0;
    let taskRamMB = 0;
    if (scan.unnecessary.length > 0) {
      const k = await optimizer.killTasks(scan.unnecessary.map((p) => p.pid), whitelist);
      killedCount = k.killedCount;
      taskRamMB = k.freedMB;
    }

    const ram = await optimizer.cleanRam().catch(() => ({ freedMB: 0 }));

    return {
      active: true,
      previousPowerPlanGuid: prevGuid,
      activePowerPlan: switchedPlan,
      killedCount,
      freedRamMB: Number(((ram.freedMB || 0) + taskRamMB).toFixed(1))
    };
  } else {
    if (previousPowerPlanGuid) {
      await optimizer.setPowerPlan(previousPowerPlanGuid).catch(() => {});
    }
    return { active: false, restoredGuid: previousPowerPlanGuid || null };
  }
}

module.exports = {
  getLiveTelemetry,
  analyzeFolderSpace,
  scanDuplicateFiles,
  scanEmptyAndShortcuts,
  deleteEmptyAndShortcuts,
  listCuratedServices,
  setServiceMode,
  listAppxApps,
  removeAppxApp,
  getPrivacySettings,
  setPrivacySetting,
  listContextMenuHandlers,
  toggleContextMenuHandler,
  getNetworkStatus,
  setAdapterDns,
  runPingTest,
  resetNetworkStack,
  getHardwareDetails,
  toggleFocusBoost
};
