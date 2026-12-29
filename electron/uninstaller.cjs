const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const optimizer = require('./optimizer.cjs');

// Ironclad guardrails: NEVER scan or allow deleting root/system/generic paths
const PROTECTED_DIR_NAMES = new Set([
  'windows', 'system32', 'syswow64', 'program files', 'program files (x86)',
  'programdata', 'common files', 'microsoft', 'microsoft.net', 'windowsapps',
  'packages', 'temp', 'users', 'appdata', 'roaming', 'local', 'locallow',
  'desktop', 'documents', 'downloads', 'pictures', 'videos', 'music',
  'start menu', 'programs', 'startup', 'drivers', 'intel', 'amd', 'nvidia',
  'nvidia corporation', 'realtek', 'pulsetune', 'antigravity', '.gemini',
  'application', 'application data', 'bin', 'app', 'apps', 'client', 'core',
  'data', 'common', 'shared', 'default', 'public', 'all users', 'cookies',
  'history', 'recent', 'sendto', 'templates', 'nethood', 'printhood', 'local settings'
]);

// Generic publishers whose root folder should NOT be blindly wiped when uninstalling 1 app
const GENERIC_PUBLISHERS = new Set([
  'microsoft', 'microsoft corporation', 'google', 'google llc', 'adobe',
  'adobe inc.', 'adobe systems incorporated', 'mozilla', 'mozilla corporation',
  'apple', 'apple inc.', 'intel', 'intel corporation', 'amd',
  'advanced micro devices, inc.', 'nvidia', 'nvidia corporation', 'oracle',
  'oracle corporation', 'jetbrains', 'valve', 'meta', 'opera', 'opera software'
]);

// Protected registry prefixes that must NEVER be deleted as a whole
const PROTECTED_REG_KEYS = new Set([
  'hkcu:\\software',
  'hkcu:\\software\\microsoft',
  'hkcu:\\software\\policies',
  'hkcu:\\software\\classes',
  'hklm:\\software',
  'hklm:\\software\\microsoft',
  'hklm:\\software\\policies',
  'hklm:\\software\\classes',
  'hklm:\\software\\wow6432node',
  'hklm:\\software\\wow6432node\\microsoft',
  'hklm:\\software\\wow6432node\\policies'
]);

function normalizePath(p) {
  return String(p || '').trim().replace(/^"+|"+$/g, '').replace(/[\\\/]+$/, '');
}

function isSafeToDeletePath(targetPath) {
  const norm = normalizePath(targetPath);
  if (!norm || norm.length < 6) return false;
  if (!/^[a-zA-Z]:\\/.test(norm)) return false;

  const parts = norm.split('\\').filter(Boolean);
  // Never delete drive root (C:\) or 1st-level system dirs (C:\Windows, C:\Users, C:\Program Files)
  if (parts.length < 3) {
    // Allow 2nd-level ONLY if it's a clearly non-protected folder on a non-C drive? Better require >= 3 segments OR explicitly safe non-system 2nd-level on D:/F:/G:
    if (parts.length === 2 && parts[0].toLowerCase() === 'c:') return false;
  }

  const low = norm.toLowerCase();
  if (low.startsWith('c:\\windows')) return false;
  if (low === 'c:\\program files' || low === 'c:\\program files (x86)' || low === 'c:\\programdata') return false;
  if (low === os.homedir().toLowerCase()) return false;

  const base = parts[parts.length - 1].toLowerCase();
  if (PROTECTED_DIR_NAMES.has(base)) return false;

  // Never allow deleting top-level AppData or Start Menu\Programs
  const localApp = (process.env.LOCALAPPDATA || '').toLowerCase();
  const roamingApp = (process.env.APPDATA || '').toLowerCase();
  if (low === localApp || low === roamingApp || low === path.join(localApp, 'programs')) return false;
  if (low.endsWith('\\start menu\\programs') || low.endsWith('\\desktop') || low.endsWith('\\documents')) return false;

  return true;
}

function isSafeToDeleteRegKey(regPath) {
  const norm = String(regPath || '').trim().replace(/[\\\/]+$/, '');
  const low = norm.toLowerCase();
  if (!low.startsWith('hkcu:\\') && !low.startsWith('hklm:\\')) return false;
  if (PROTECTED_REG_KEYS.has(low)) return false;

  // Must be at least 3 segments deep for HKCU\Software\<App> or 4 for WOW6432Node
  const segs = low.split('\\').filter(Boolean);
  if (segs.length < 3) return false;
  if (segs[1] === 'software' && segs[2] === 'wow6432node' && segs.length < 4) return false;

  // Never delete Microsoft\Windows\CurrentVersion\Run itself (only specific values!)
  if (low.endsWith('\\currentversion\\run') || low.endsWith('\\currentversion\\uninstall')) return false;
  if (low.includes('\\microsoft\\windows\\currentversion\\') && !low.includes('\\uninstall\\') && !low.includes('\\app paths\\')) {
    return false;
  }

  const leaf = segs[segs.length - 1];
  if (PROTECTED_DIR_NAMES.has(leaf) || GENERIC_PUBLISHERS.has(leaf)) return false;

  return true;
}

function getFolderSizeMB(targetPath) {
  let bytes = 0;
  let files = 0;
  if (!fs.existsSync(targetPath)) return { sizeMB: 0, files: 0 };
  try {
    const stat = fs.lstatSync(targetPath);
    if (stat.isFile()) return { sizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)), files: 1 };
    if (!stat.isDirectory()) return { sizeMB: 0, files: 0 };
  } catch {
    return { sizeMB: 0, files: 0 };
  }

  const stack = [targetPath];
  let visitedDirs = 0;
  while (stack.length > 0 && visitedDirs < 4000) {
    const current = stack.pop();
    visitedDirs++;
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (e.isSymbolicLink()) continue;
      const full = path.join(current, e.name);
      if (e.isDirectory()) {
        stack.push(full);
      } else if (e.isFile()) {
        try {
          bytes += fs.statSync(full).size;
          files += 1;
        } catch {}
      }
    }
  }
  return { sizeMB: Number((bytes / (1024 * 1024)).toFixed(2)), files };
}

function cleanAppNameTokens(displayName, publisher, installLocation) {
  const tokens = new Set();
  const rawName = String(displayName || '').trim();
  if (!rawName) return [];

  // Strip trailing version numbers, architectures, parentheses e.g. "VLC media player (64-bit)" -> "VLC media player"
  const stripped = rawName
    .replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/\s+v?\d+(\.\d+){1,3}.*$/i, '')
    .replace(/\s+(x64|x86|64-bit|32-bit|win64|win32)$/i, '')
    .trim();

  for (const candidate of [rawName, stripped]) {
    if (candidate.length >= 3 && !PROTECTED_DIR_NAMES.has(candidate.toLowerCase()) && !GENERIC_PUBLISHERS.has(candidate.toLowerCase())) {
      tokens.add(candidate);
    }
  }

  // Also add the leaf folder name of InstallLocation if specific (walk up if leaf is generic like 'Application' or 'bin')
  const normLoc = normalizePath(installLocation);
  if (normLoc && normLoc.includes('\\')) {
    let leaf = path.basename(normLoc);
    if (PROTECTED_DIR_NAMES.has(leaf.toLowerCase())) {
      leaf = path.basename(path.dirname(normLoc));
    }
    if (leaf.length >= 3 && !PROTECTED_DIR_NAMES.has(leaf.toLowerCase()) && !GENERIC_PUBLISHERS.has(leaf.toLowerCase())) {
      tokens.add(leaf);
    }
  }

  return Array.from(tokens);
}

async function listInstalledApps() {
  const script = String.raw`
$hives = @(
  @{ Path = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'; Scope = 'System (64-bit)' },
  @{ Path = 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'; Scope = 'System (32-bit)' },
  @{ Path = 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*'; Scope = 'Current User' }
)

$seen = @{}
$apps = @()

foreach ($h in $hives) {
  Get-ItemProperty -Path $h.Path -ErrorAction SilentlyContinue | ForEach-Object {
    $name = "$($_.DisplayName)".Trim()
    if (-not $name) { return }
    if ($_.SystemComponent -eq 1) { return }
    if ($_.ParentKeyName) { return }
    if ($_.ReleaseType -match 'Update|Hotfix|Security Update') { return }

    $uninst = "$($_.UninstallString)".Trim()
    $quiet = "$($_.QuietUninstallString)".Trim()
    if (-not $uninst -and -not $quiet) { return }

    $psPath = "$($_.PSPath)" -replace '^Microsoft\.PowerShell\.Core\\Registry::', ''
    $regPath = $psPath -replace '^HKEY_LOCAL_MACHINE\\', 'HKLM:\' -replace '^HKEY_CURRENT_USER\\', 'HKCU:\'
    $dedupeKey = "$($name.ToLower())|$($h.Scope)"
    if ($seen.ContainsKey($dedupeKey)) { return }
    $seen[$dedupeKey] = $true

    $loc = "$($_.InstallLocation)".Trim()
    if (-not $loc -and $_.DisplayIcon) {
      $iconPath = ("$($_.DisplayIcon)" -split ',')[0].Trim('"')
      if ($iconPath -and (Test-Path $iconPath -ErrorAction SilentlyContinue)) {
        $parentDir = Split-Path -Path $iconPath -Parent
        if ($parentDir -and ($parentDir -notmatch '\\Windows\\Installer')) { $loc = $parentDir }
      }
    }

    $sizeKB = 0
    if ($_.EstimatedSize) { [void][int64]::TryParse("$($_.EstimatedSize)", [ref]$sizeKB) }

    $isProtected = ($name -match 'Microsoft Visual C\+\+|Windows SDK|\.NET (Runtime|SDK|Desktop)|PulseTune|Antigravity')

    $apps += @{
      id = $regPath
      name = $name
      version = "$($_.DisplayVersion)".Trim()
      publisher = "$($_.Publisher)".Trim()
      installDate = "$($_.InstallDate)".Trim()
      installLocation = $loc
      sizeMB = [math]::Round($sizeKB / 1024.0, 2)
      uninstallString = $uninst
      quietUninstallString = $quiet
      scope = $h.Scope
      registryKey = $regPath
      isProtected = $isProtected
    }
  }
}

$sorted = $apps | Sort-Object { $_.name }
@{ apps = @($sorted) } | ConvertTo-Json -Depth 4 -Compress
`;
  const data = await optimizer.runPowerShellJson(script, 30000);
  return { apps: Array.isArray(data.apps) ? data.apps : [] };
}

function parseUninstallCommand(cmdString) {
  const raw = String(cmdString || '').trim();
  if (!raw) return null;

  // Handle MsiExec /I{GUID} -> convert /I to /X for uninstall
  if (/msiexec(\.exe)?/i.test(raw)) {
    const fixed = raw.replace(/\s\/[iI](\s*\{)/, ' /X$1');
    const args = fixed.replace(/^"?.*?msiexec(\.exe)?"?\s*/i, '').trim();
    return { exe: 'msiexec.exe', args };
  }

  // Quoted executable: "C:\Path\unins000.exe" /args
  const quoted = raw.match(/^"([^"]+)"\s*(.*)$/);
  if (quoted) {
    return { exe: quoted[1], args: quoted[2] || '' };
  }

  // Unquoted executable containing .exe
  const exeMatch = raw.match(/^(.+?\.exe)\s*(.*)$/i);
  if (exeMatch) {
    return { exe: exeMatch[1].trim(), args: exeMatch[2] || '' };
  }

  const firstSpace = raw.indexOf(' ');
  if (firstSpace > 0) {
    return { exe: raw.slice(0, firstSpace), args: raw.slice(firstSpace + 1).trim() };
  }
  return { exe: raw, args: '' };
}

async function runStandardUninstaller(app) {
  const cmdStr = app.uninstallString || app.quietUninstallString;
  const parsed = parseUninstallCommand(cmdStr);
  if (!parsed || !parsed.exe) {
    return { ok: false, skipped: true, message: 'No valid standard uninstaller command found. Proceed directly to Deep Leftover Scan.' };
  }

  if (parsed.exe.toLowerCase() !== 'msiexec.exe' && !fs.existsSync(parsed.exe)) {
    return {
      ok: false,
      missingBinary: true,
      message: `Original uninstaller binary not found (${parsed.exe}). You can proceed directly to Deep Leftover Scan to remove stale files & registry entries.`
    };
  }

  return new Promise((resolve) => {
    const fullCmd = parsed.args ? `"${parsed.exe}" ${parsed.args}` : `"${parsed.exe}"`;
    const child = spawn('cmd.exe', ['/c', fullCmd], {
      windowsHide: false,
      stdio: 'ignore'
    });

    child.on('error', (err) => {
      resolve({ ok: false, message: `Could not launch uninstaller: ${err.message}` });
    });

    child.on('close', (code) => {
      // Exit code 0 or 3010 (reboot required) = success; 1602 = user canceled MSI
      resolve({
        ok: code === 0 || code === 3010,
        exitCode: code,
        canceled: code === 1602,
        message:
          code === 0 || code === 3010
            ? 'Official uninstaller finished. Ready for Deep Leftover Scan.'
            : code === 1602
            ? 'Uninstaller was canceled by user.'
            : `Uninstaller exited with code ${code}. You can now scan for remaining leftovers.`
      });
    });
  });
}

async function scanAppLeftovers(app) {
  const tokens = cleanAppNameTokens(app.name, app.publisher, app.installLocation);
  const tokenLower = tokens.map((t) => t.toLowerCase());
  const pubClean = String(app.publisher || '').trim();
  const isGenericPub = !pubClean || GENERIC_PUBLISHERS.has(pubClean.toLowerCase());

  const localApp = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const roamingApp = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const programData = process.env.PROGRAMDATA || 'C:\\ProgramData';
  const home = os.homedir();

  const fileCandidates = new Map();
  const addFileItem = (fullPath, category, selectedByDefault = true) => {
    const norm = normalizePath(fullPath);
    if (!norm || !fs.existsSync(norm)) return;
    try {
      if (fs.lstatSync(norm).isSymbolicLink()) return;
    } catch { return; }
    if (!isSafeToDeletePath(norm)) return;
    const key = norm.toLowerCase();
    if (fileCandidates.has(key)) return;
    const stats = getFolderSizeMB(norm);
    fileCandidates.set(key, {
      id: `file:${key}`,
      path: norm,
      category,
      sizeMB: stats.sizeMB,
      fileCount: stats.files,
      selectedByDefault
    });
  };

  // 1. Exact InstallLocation leftover (walk up one level if it ends in generic \Application or \bin)
  if (app.installLocation) {
    let loc = normalizePath(app.installLocation);
    const leaf = path.basename(loc).toLowerCase();
    if (leaf === 'application' || leaf === 'bin') {
      const parent = path.dirname(loc);
      if (isSafeToDeletePath(parent)) loc = parent;
    }
    addFileItem(loc, 'Install Folder', true);
  }

  // 2. Scan AppData (Roaming, Local, LocalLow, Local\Programs), ProgramData, Temp, Program Files, Start Menu, Desktop & ALL drives
  const localLow = path.join(home, 'AppData', 'LocalLow');
  const userTemp = process.env.TEMP || path.join(localApp, 'Temp');
  const scanRoots = [
    { dir: roamingApp, category: 'AppData (Roaming Settings)', defaultSel: true },
    { dir: localApp, category: 'AppData (Local Cache/Data)', defaultSel: true },
    { dir: localLow, category: 'AppData (LocalLow Data)', defaultSel: true },
    { dir: path.join(localApp, 'Programs'), category: 'User Programs Folder', defaultSel: true },
    { dir: programData, category: 'ProgramData (Shared Config)', defaultSel: true },
    { dir: userTemp, category: 'Temp Leftovers', defaultSel: true },
    { dir: 'C:\\Program Files', category: 'Program Files Leftover', defaultSel: true },
    { dir: 'C:\\Program Files (x86)', category: 'Program Files (x86) Leftover', defaultSel: true },
    { dir: path.join(roamingApp, 'Microsoft', 'Windows', 'Start Menu', 'Programs'), category: 'Start Menu Shortcut', defaultSel: true },
    { dir: path.join(programData, 'Microsoft', 'Windows', 'Start Menu', 'Programs'), category: 'Start Menu Shortcut', defaultSel: true },
    { dir: path.join(home, 'Desktop'), category: 'Desktop Shortcut', defaultSel: true },
    { dir: path.join(home, 'Documents'), category: 'User Documents Data (Review)', defaultSel: false }
  ];

  // Also scan other attached drives (D:\, E:\, F:\, G:\...) top-level for custom-installed folders
  for (const letter of ['D', 'E', 'F', 'G', 'H']) {
    const drvRoot = `${letter}:\\`;
    if (fs.existsSync(drvRoot)) {
      scanRoots.push({ dir: drvRoot, category: `${letter}: Drive App Folder`, defaultSel: true });
    }
  }

  const matchesToken = (entryName) => {
    const low = entryName.toLowerCase().replace(/\.lnk$/i, '');
    if (PROTECTED_DIR_NAMES.has(low)) return false;
    for (const tk of tokenLower) {
      if (low === tk) return true;
      // Match dotfolder (e.g. .vscode) or exact prefix with space/dash/dot when token >= 4 chars
      if (tk.length >= 4 && (low === `.${tk}` || low.startsWith(`${tk} `) || low.startsWith(`${tk}-`) || low.startsWith(`${tk}_`))) {
        return true;
      }
    }
    return false;
  };

  for (const root of scanRoots) {
    if (!fs.existsSync(root.dir)) continue;
    try {
      const entries = fs.readdirSync(root.dir, { withFileTypes: true });
      for (const entry of entries) {
        if (matchesToken(entry.name)) {
          addFileItem(path.join(root.dir, entry.name), root.category, root.defaultSel);
        }
        // Check Publisher\AppName nested folder (e.g., AppData\Roaming\Adobe\Photoshop)
        if (entry.isDirectory() && pubClean && entry.name.toLowerCase() === pubClean.toLowerCase()) {
          const pubDir = path.join(root.dir, entry.name);
          try {
            for (const sub of fs.readdirSync(pubDir, { withFileTypes: true })) {
              if (matchesToken(sub.name)) {
                addFileItem(path.join(pubDir, sub.name), root.category, root.defaultSel);
              }
            }
          } catch {}
        }
      }
    } catch {}
  }

  // Check home dotfiles (e.g., ~/.appname)
  try {
    for (const entry of fs.readdirSync(home, { withFileTypes: true })) {
      if (entry.name.startsWith('.') && matchesToken(entry.name.slice(1))) {
        addFileItem(path.join(home, entry.name), 'User Profile Config', true);
      }
    }
  } catch {}

  // 3. Scan Windows Registry Settings, Changed Configs, Startup Entries & Stale Uninstall Keys
  const tokensJson = JSON.stringify(tokenLower);
  const safePub = pubClean.replace(/'/g, "''");
  const safeRegKey = String(app.registryKey || '').replace(/'/g, "''");
  const safeInstallLoc = normalizePath(app.installLocation).toLowerCase().replace(/'/g, "''");

  const regScript = String.raw`
$tokens = '__TOKENS__' | ConvertFrom-Json
$pub = '__PUB__'
$origUninstallKey = '__UNINSTKEY__'
$installLoc = '__INSTALLLOC__'
$isGenericPub = __GENPUB__
$found = @()
$seenReg = @{}

function Add-RegFound($path, $valName, $cat, $kind) {
  $key = "$($path.ToLower())|$($valName.ToLower())"
  if ($seenReg.ContainsKey($key)) { return }
  $seenReg[$key] = $true
  $script:found += @{
    id = "reg:$key"
    path = $path
    valueName = $valName
    category = $cat
    kind = $kind
    selectedByDefault = $true
  }
}

function Test-MatchesToken($name) {
  $low = "$name".ToLower().Trim()
  if (-not $low) { return $false }
  foreach ($tk in $tokens) {
    $t = "$tk".ToLower().Trim()
    if (-not $t -or $t.Length -lt 3) { continue }
    if ($low -eq $t) { return $true }
    if ($t.Length -ge 4 -and ($low.StartsWith($t + ' ') -or $low.StartsWith($t + '-') -or $low.StartsWith($t + '_'))) { return $true }
  }
  return $false
}

# A. Check if original Uninstall entry still exists (orphan/stale entry)
if ($origUninstallKey -and (Test-Path $origUninstallKey -ErrorAction SilentlyContinue)) {
  Add-RegFound $origUninstallKey '' 'Stale Uninstall Entry' 'key'
}

# B. Software settings keys across HKCU & HKLM (64-bit & 32-bit)
$swRoots = @(
  @{ Root = 'HKCU:\Software'; Label = 'User App Settings (HKCU)' },
  @{ Root = 'HKLM:\SOFTWARE'; Label = 'System App Settings (HKLM)' },
  @{ Root = 'HKLM:\SOFTWARE\WOW6432Node'; Label = 'System App Settings (32-bit)' }
)

foreach ($sr in $swRoots) {
  if (-not (Test-Path $sr.Root -ErrorAction SilentlyContinue)) { continue }
  Get-ChildItem -Path $sr.Root -ErrorAction SilentlyContinue | ForEach-Object {
    $childName = $_.PSChildName
    if (Test-MatchesToken $childName) {
      Add-RegFound "$($sr.Root)\$childName" '' $sr.Label 'key'
    }
    if ($pub -and $childName.ToLower() -eq $pub.ToLower()) {
      $pubKey = "$($sr.Root)\$childName"
      Get-ChildItem -Path $pubKey -ErrorAction SilentlyContinue | ForEach-Object {
        if (Test-MatchesToken $_.PSChildName) {
          Add-RegFound "$pubKey\$($_.PSChildName)" '' $sr.Label 'key'
        }
      }
      if (-not $isGenericPub) {
        $subCount = (Get-ChildItem -Path $pubKey -ErrorAction SilentlyContinue).Count
        if ($subCount -eq 0) {
          Add-RegFound $pubKey '' $sr.Label 'key'
        }
      }
    }
  }
}

# C. Startup Run values referencing this app or its install path
$runKeys = @(
  'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run',
  'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Run',
  'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Run'
)
foreach ($rk in $runKeys) {
  $obj = Get-ItemProperty -Path $rk -ErrorAction SilentlyContinue
  if (-not $obj) { continue }
  $obj.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
    $vn = $_.Name
    $vv = "$($_.Value)".ToLower()
    $hit = (Test-MatchesToken $vn) -or ($installLoc.Length -ge 6 -and $vv.Contains($installLoc))
    if ($hit) {
      Add-RegFound $rk $vn 'Startup Run Entry' 'value'
    }
  }
}

# D. App Paths referencing the install location
if ($installLoc.Length -ge 6) {
  $apRoot = 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths'
  Get-ChildItem -Path $apRoot -ErrorAction SilentlyContinue | ForEach-Object {
    $defVal = (Get-ItemProperty -Path $_.PSPath -ErrorAction SilentlyContinue).'(default)'
    if ($defVal -and "$defVal".ToLower().Contains($installLoc)) {
      Add-RegFound "$apRoot\$($_.PSChildName)" '' 'Windows App Paths' 'key'
    }
  }
}

@{ registry = @($found) } | ConvertTo-Json -Depth 4 -Compress
`
    .replace('__TOKENS__', tokensJson.replace(/'/g, "''"))
    .replace('__PUB__', safePub)
    .replace('__UNINSTKEY__', safeRegKey)
    .replace('__INSTALLLOC__', safeInstallLoc)
    .replace('__GENPUB__', isGenericPub ? '$true' : '$false');

  let regItems = [];
  try {
    const regData = await optimizer.runPowerShellJson(regScript, 25000);
    const rawList = Array.isArray(regData.registry) ? regData.registry : [];
    regItems = rawList.filter((item) => {
      if (item.kind === 'value') return true;
      return isSafeToDeleteRegKey(item.path);
    });
  } catch {}

  const files = Array.from(fileCandidates.values()).sort((a, b) => b.sizeMB - a.sizeMB);
  const totalSizeMB = Number(files.reduce((s, f) => s + f.sizeMB, 0).toFixed(2));

  return {
    appName: app.name,
    files,
    registry: regItems,
    totalSizeMB,
    scannedAt: new Date().toISOString()
  };
}

function forceDeletePathSync(targetPath) {
  if (!fs.existsSync(targetPath)) return { freedBytes: 0, ok: true };
  let freedBytes = 0;

  const walk = (current) => {
    let st;
    try {
      st = fs.lstatSync(current);
    } catch {
      return;
    }
    if (st.isSymbolicLink() || st.isFile()) {
      try {
        freedBytes += st.size || 0;
        try { fs.chmodSync(current, 0o666); } catch {}
        fs.unlinkSync(current);
      } catch {}
      return;
    }
    if (st.isDirectory()) {
      let entries = [];
      try {
        entries = fs.readdirSync(current);
      } catch {
        return;
      }
      for (const name of entries) {
        walk(path.join(current, name));
      }
      try { fs.rmdirSync(current); } catch {}
    }
  };

  walk(targetPath);
  return { freedBytes, ok: !fs.existsSync(targetPath) };
}

async function purgeAppLeftovers({ filePaths = [], registryItems = [], createRestorePoint = false, installLocation = '', appName = '' }) {
  const failed = [];
  let filesRemovedCount = 0;
  let totalFreedBytes = 0;
  let registryRemovedCount = 0;
  let restorePointCreated = false;
  let stoppedProcesses = 0;

  if (createRestorePoint) {
    try {
      const rp = await optimizer.runAdminMaintenance('restore_point');
      restorePointCreated = Boolean(rp.ok);
    } catch {}
  }

  // 0. Stop any running processes whose executable lives inside the app's install folder so locked files unlock completely
  const normInst = normalizePath(installLocation).toLowerCase();
  if (normInst && normInst.length >= 6 && isSafeToDeletePath(normInst)) {
    try {
      const stopPs = String.raw`
$targetDir = '__DIR__'
$killed = 0
Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
  try {
    $p = "$($_.Path)".ToLower()
    if ($p -and $p.StartsWith($targetDir) -and $_.ProcessName -notmatch 'PulseTune|explorer|Antigravity') {
      Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
      $killed++
    }
  } catch {}
}
if ($killed -gt 0) { Start-Sleep -Milliseconds 900 }
@{ killed = $killed } | ConvertTo-Json -Compress
`.replace('__DIR__', normInst.replace(/'/g, "''"));
      const kRes = await optimizer.runPowerShellJson(stopPs, 15000);
      stoppedProcesses = Number(kRes.killed) || 0;
    } catch {}
  }

  // 1. Permanently delete checked leftover folders & files
  for (const rawPath of filePaths) {
    if (!isSafeToDeletePath(rawPath)) {
      failed.push({ item: rawPath, reason: 'Blocked by system safety guard' });
      continue;
    }
    try {
      const res = forceDeletePathSync(rawPath);
      totalFreedBytes += res.freedBytes;
      if (res.ok) {
        filesRemovedCount += 1;
      } else {
        failed.push({ item: rawPath, reason: 'Some files locked or require Administrator mode' });
      }
    } catch (err) {
      failed.push({ item: rawPath, reason: err.message });
    }
  }

  // 2. Remove checked leftover Registry keys & values
  const safeRegPayload = [];
  for (const item of registryItems) {
    if (item.kind === 'value') {
      if (item.path && item.valueName) safeRegPayload.push(item);
    } else if (isSafeToDeleteRegKey(item.path)) {
      safeRegPayload.push(item);
    } else {
      failed.push({ item: item.path, reason: 'Protected registry hive blocked' });
    }
  }

  if (safeRegPayload.length > 0) {
    const payloadJson = JSON.stringify(safeRegPayload).replace(/'/g, "''");
    const ps = String.raw`
$items = '__ITEMS__' | ConvertFrom-Json
$removed = 0
$errs = @()
foreach ($it in $items) {
  try {
    if ($it.kind -eq 'value') {
      Remove-ItemProperty -Path $it.path -Name $it.valueName -Force -ErrorAction Stop
      $removed++
    } else {
      if (Test-Path $it.path) {
        Remove-Item -Path $it.path -Recurse -Force -ErrorAction Stop
        $removed++
      }
    }
  } catch {
    $errs += @{ item = "$($it.path) $($it.valueName)".Trim(); reason = $_.Exception.Message }
  }
}
@{ removed = $removed; errs = @($errs) } | ConvertTo-Json -Depth 4 -Compress
`.replace('__ITEMS__', payloadJson);

    try {
      const r = await optimizer.runPowerShellJson(ps, 30000);
      registryRemovedCount = Number(r.removed) || 0;
      if (Array.isArray(r.errs)) {
        for (const e of r.errs) failed.push(e);
      }
    } catch (err) {
      failed.push({ item: 'Registry cleanup', reason: err.message });
    }
  }

  return {
    filesRemovedCount,
    freedMB: Number((totalFreedBytes / (1024 * 1024)).toFixed(2)),
    registryRemovedCount,
    stoppedProcesses,
    restorePointCreated,
    failed,
    timestamp: new Date().toISOString()
  };
}

module.exports = {
  listInstalledApps,
  runStandardUninstaller,
  scanAppLeftovers,
  purgeAppLeftovers
};
