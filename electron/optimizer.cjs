const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

// Hardcoded ironclad protected processes — NEVER allowed to be terminated
const PROTECTED_PROCESSES = new Set([
  'system', 'idle', 'registry', 'smss', 'csrss', 'wininit', 'services', 'lsass',
  'lsaiso', 'svchost', 'fontdrvhost', 'dwm', 'winlogon', 'explorer', 'taskhostw',
  'sihost', 'ctfmon', 'runtimebroker', 'searchhost', 'startmenuexperiencehost',
  'shellexperiencehost', 'textinputhost', 'applicationframehost', 'msmpeng',
  'mpdefendercoreservice', 'nissrv', 'securityhealthservice', 'securityhealthsystray',
  'audiodg', 'rtkauduservice64', 'amdrsserv', 'amdow', 'cncmd', 'bijoybayanno',
  'fxsound', 'pulsetune', 'electron', 'antigravity', 'language_server', 'conhost',
  'powershell', 'pwsh', 'cmd', 'dllhost', 'spoolsv', 'wudfhost', 'dashost',
  'memory compression', 'ntoskrnl', 'vmmem', 'wslservice', 'searchindexer'
]);

// Curated default unnecessary background helper / updater / telemetry processes
const DEFAULT_UNNECESSARY_TARGETS = [
  'googleupdate',
  'googlecrashhandler',
  'googlecrashhandler64',
  'microsoftedgeupdate',
  'browser_assistant',
  'opera_autoupdate',
  'adobeupdateservice',
  'adobearm',
  'adobeipcbroker',
  'ccxprocess',
  'cclibrary',
  'coresync',
  'creative cloud',
  'creative cloud helper',
  'phoneexperiencehost',
  'yourphone',
  'gamebarpresencewriter',
  'widgets',
  'widgetservice',
  'compattelrunner',
  'spotifywebhelper',
  'jusched',
  'jucheck',
  'onedrivesetup',
  'fdm',
  'idm',
  'utorrent',
  'bittorrent',
  'steamwebhelper',
  'epicwebhelper',
  'discordupdate',
  'teamsupdate'
];

function runPowerShell(script, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', '-'],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
    );

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { child.kill(); } catch {}
        reject(new Error('PowerShell operation timed out'));
      }
    }, timeoutMs);

    child.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
    child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });
    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() });
      }
    });

    child.stdin.write('[Console]::OutputEncoding = [System.Text.Encoding]::UTF8\n' + script + '\n');
    child.stdin.end();
  });
}

async function runPowerShellJson(script, timeoutMs = 120000) {
  const res = await runPowerShell(script, timeoutMs);
  if (!res.stdout) {
    throw new Error(res.stderr || 'Empty response from system query');
  }
  // Extract JSON payload cleanly if any stray warnings occurred
  const lines = res.stdout.split(/\r?\n/);
  const jsonStart = lines.findIndex((l) => l.trim().startsWith('{') || l.trim().startsWith('['));
  const raw = jsonStart >= 0 ? lines.slice(jsonStart).join('\n') : res.stdout;
  return JSON.parse(raw);
}

// Detect PulseTune's own active portable runtime & active NSIS temp folders so we never report/delete our own running binary
function isFileLockedSync(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r+');
    fs.closeSync(fd);
    return false;
  } catch (err) {
    if (err && (err.code === 'EBUSY' || err.code === 'EPERM' || err.code === 'EACCES')) {
      return true;
    }
    return false;
  }
}

function getOwnAndActiveNsisRoots() {
  const excluded = new Set();
  const userTemp = (process.env.TEMP || path.join(os.homedir(), 'AppData', 'Local', 'Temp')).toLowerCase().replace(/[\\\/]+$/, '');
  const execDir = path.dirname(process.execPath).toLowerCase().replace(/[\\\/]+$/, '');

  // If PulseTune is running from inside %TEMP%, exclude its own top-level extraction directory
  if (execDir.startsWith(userTemp + '\\')) {
    const rel = execDir.slice(userTemp.length + 1);
    const topDir = rel.split('\\')[0];
    if (topDir) excluded.add(path.join(userTemp, topDir));
  }
  excluded.add(execDir);

  // Exclude active NSIS portable stub folders (ns*.tmp where a DLL is actively locked by a running portable EXE)
  if (fs.existsSync(userTemp)) {
    try {
      for (const entry of fs.readdirSync(userTemp, { withFileTypes: true })) {
        if (entry.isDirectory() && /^ns[a-z0-9]+\.tmp$/i.test(entry.name)) {
          const full = path.join(userTemp, entry.name);
          const dllChecks = ['System.dll', 'StdUtils.dll', 'nsis7z.dll', 'app-64.7z'];
          let activeStub = false;
          for (const d of dllChecks) {
            const dp = path.join(full, d);
            if (fs.existsSync(dp) && isFileLockedSync(dp)) {
              activeStub = true;
              break;
            }
          }
          if (activeStub) {
            excluded.add(full.toLowerCase());
          }
        }
      }
    } catch {}
  }
  return excluded;
}

function isExcludedPath(fullPath, excludedRoots) {
  const low = fullPath.toLowerCase().replace(/[\\\/]+$/, '');
  for (const root of excludedRoots) {
    if (low === root || low.startsWith(root + '\\')) return true;
  }
  return false;
}

// Fast native Node recursive directory size helper separating Reclaimable vs Locked/In-Use bytes
function getDirStatsSync(targetPath, opts = {}) {
  const { excludedRoots = new Set(), checkLocks = false, lockMinBytes = 0 } = opts;
  let bytes = 0;
  let files = 0;
  let lockedBytes = 0;
  let lockedFiles = 0;

  if (!fs.existsSync(targetPath)) return { bytes: 0, files: 0, lockedBytes: 0, lockedFiles: 0 };
  const stack = [targetPath];
  while (stack.length > 0) {
    const current = stack.pop();
    if (isExcludedPath(current, excludedRoots)) continue;
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (isExcludedPath(full, excludedRoots)) continue;
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        try {
          const st = fs.statSync(full);
          if (checkLocks && st.size >= lockMinBytes && isFileLockedSync(full)) {
            lockedBytes += st.size;
            lockedFiles += 1;
          } else {
            bytes += st.size;
            files += 1;
          }
        } catch {}
      }
    }
  }
  return { bytes, files, lockedBytes, lockedFiles };
}

// Recursive per-file deleter: never aborts an entire folder when 1 single file is locked
function clearDirContentsSync(targetPath, opts = {}) {
  const { excludedRoots = new Set() } = opts;
  if (!fs.existsSync(targetPath)) return;

  const walkAndDelete = (dirPath, isRoot) => {
    if (isExcludedPath(dirPath, excludedRoots)) return;
    let entries;
    try {
      entries = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      if (isExcludedPath(full, excludedRoots)) continue;
      if (entry.isSymbolicLink()) {
        try { fs.unlinkSync(full); } catch {}
        continue;
      }
      if (entry.isDirectory()) {
        walkAndDelete(full, false);
        try { fs.rmdirSync(full); } catch {}
      } else {
        try {
          try { fs.chmodSync(full, 0o666); } catch {}
          fs.unlinkSync(full);
        } catch {
          // Skip actively locked file safely without aborting sibling files
        }
      }
    }
    if (!isRoot) {
      try { fs.rmdirSync(dirPath); } catch {}
    }
  };

  walkAndDelete(targetPath, true);
}

async function getRunningBrowserNames() {
  try {
    const res = await runPowerShellJson(`
      $names = @(Get-Process chrome, msedge, firefox, brave, opera -ErrorAction SilentlyContinue | Select-Object -ExpandProperty ProcessName -Unique)
      @{ running = $names } | ConvertTo-Json -Compress
    `, 10000);
    const arr = Array.isArray(res.running) ? res.running : res.running ? [res.running] : [];
    return new Set(arr.map((s) => String(s).toLowerCase()));
  } catch {
    return new Set();
  }
}

function buildCleanupDefinitions() {
  const localApp = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const roamingApp = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const userTemp = process.env.TEMP || path.join(localApp, 'Temp');
  const home = os.homedir();

  // Discover dynamic Firefox profile cache directories
  const firefoxPaths = [];
  const ffRoot = path.join(localApp, 'Mozilla', 'Firefox', 'Profiles');
  if (fs.existsSync(ffRoot)) {
    try {
      for (const prof of fs.readdirSync(ffRoot, { withFileTypes: true })) {
        if (!prof.isDirectory()) continue;
        for (const sub of ['cache2', 'startupCache', 'jumpListCache', 'thumbnails']) {
          const p = path.join(ffRoot, prof.name, sub);
          if (fs.existsSync(p)) firefoxPaths.push(p);
        }
      }
    } catch {}
  }

  // Discover dynamic Chromium profile cache directories
  const collectChromiumCaches = (userDataDir) => {
    const found = [];
    if (!fs.existsSync(userDataDir)) return found;
    const topCaches = ['GrShaderCache', 'ShaderCache', path.join('GPUPersistentCache', 'DawnGraphiteCache')];
    for (const c of topCaches) {
      const p = path.join(userDataDir, c);
      if (fs.existsSync(p)) found.push(p);
    }
    try {
      for (const entry of fs.readdirSync(userDataDir, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        if (entry.name === 'Default' || entry.name.startsWith('Profile ')) {
          for (const sub of ['Cache', 'Code Cache', 'GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache']) {
            const p = path.join(userDataDir, entry.name, sub);
            if (fs.existsSync(p)) found.push(p);
          }
        }
      }
    } catch {}
    return found;
  };

  // Discover Android Studio log/tmp folders
  const androidStudioPaths = [];
  const googleLocal = path.join(localApp, 'Google');
  if (fs.existsSync(googleLocal)) {
    try {
      for (const entry of fs.readdirSync(googleLocal, { withFileTypes: true })) {
        if (entry.isDirectory() && entry.name.startsWith('AndroidStudio')) {
          for (const sub of ['log', 'tmp']) {
            const p = path.join(googleLocal, entry.name, sub);
            if (fs.existsSync(p)) androidStudioPaths.push(p);
          }
        }
      }
    } catch {}
  }

  return [
    {
      id: 'user_temp',
      category: 'System',
      name: 'User Temporary Files',
      description: 'AppData Local Temp leftovers created by installers and apps',
      paths: [userTemp],
      defaultSelected: true
    },
    {
      id: 'win_temp',
      category: 'System',
      name: 'Windows Temporary Folder',
      description: 'System-wide temporary files in C:\\Windows\\Temp',
      paths: ['C:\\Windows\\Temp'],
      defaultSelected: true,
      note: 'Protected files require Administrator mode'
    },
    {
      id: 'thumbnails',
      category: 'System',
      name: 'Explorer Thumbnail Cache',
      description: 'Cached Explorer preview thumbnails (rebuilt automatically)',
      paths: [],
      globDir: path.join(localApp, 'Microsoft', 'Windows', 'Explorer'),
      globPrefix: 'thumbcache_',
      defaultSelected: true
    },
    {
      id: 'shader_cache',
      category: 'System',
      name: 'DirectX & AMD DxCache',
      description: 'Stale DirectX (D3DSCache) and AMD DxCache shader files',
      paths: [path.join(localApp, 'D3DSCache'), path.join(localApp, 'AMD', 'DxCache')],
      defaultSelected: true
    },
    {
      id: 'wer_crash',
      category: 'System',
      name: 'Crash Dumps, WER & INetCache',
      description: 'Windows Error Reporting queues, app crash dumps, and legacy INetCache',
      paths: [
        path.join(localApp, 'Microsoft', 'Windows', 'WER'),
        path.join(localApp, 'CrashDumps'),
        path.join(localApp, 'Microsoft', 'Windows', 'INetCache')
      ],
      defaultSelected: true
    },
    {
      id: 'recycle_bin',
      category: 'System',
      name: 'Recycle Bin (All Drives)',
      description: 'Permanently empties Recycle Bin across every attached drive',
      paths: [],
      special: 'recycle_bin',
      defaultSelected: true
    },
    {
      id: 'firefox_cache',
      category: 'Browsers',
      name: 'Firefox Browser Cache',
      description: 'Web cache2, startup cache & thumbnails (bookmarks & logins safe)',
      paths: firefoxPaths,
      defaultSelected: true
    },
    {
      id: 'edge_cache',
      category: 'Browsers',
      name: 'Microsoft Edge Cache',
      description: 'HTTP cache, JS Code Cache & GPU shader cache (logins & history safe)',
      paths: collectChromiumCaches(path.join(localApp, 'Microsoft', 'Edge', 'User Data')),
      defaultSelected: true
    },
    {
      id: 'brave_cache',
      category: 'Browsers',
      name: 'Brave Browser Cache',
      description: 'HTTP cache, Code Cache & GPU cache (bookmarks & logins safe)',
      paths: collectChromiumCaches(path.join(localApp, 'BraveSoftware', 'Brave-Browser', 'User Data')),
      defaultSelected: true
    },
    {
      id: 'opera_cache',
      category: 'Browsers',
      name: 'Opera Browser Cache',
      description: 'Opera Stable & GX local cache, Code Cache & GPU cache',
      paths: [
        path.join(localApp, 'Opera Software', 'Opera Stable', 'Default', 'Cache'),
        path.join(localApp, 'Opera Software', 'Opera Stable', 'Cache'),
        path.join(roamingApp, 'Opera Software', 'Opera Stable', 'Default', 'Code Cache'),
        path.join(roamingApp, 'Opera Software', 'Opera Stable', 'Default', 'GPUCache'),
        path.join(localApp, 'Opera Software', 'Opera GX Stable', 'Cache')
      ].filter((p) => fs.existsSync(p)),
      defaultSelected: true
    },
    {
      id: 'chrome_cache',
      category: 'Browsers',
      name: 'Google Chrome Cache',
      description: 'Chrome HTTP cache, Code Cache & GPU cache (profiles & logins safe)',
      paths: collectChromiumCaches(path.join(localApp, 'Google', 'Chrome', 'User Data')),
      defaultSelected: true
    },
    {
      id: 'android_studio',
      category: 'Developer',
      name: 'Android Studio Logs & Temp',
      description: 'Diagnostic logs and temporary IDE files',
      paths: androidStudioPaths,
      defaultSelected: true
    },
    {
      id: 'dev_pkg_cache',
      category: 'Developer',
      name: 'NuGet & pip Package Caches',
      description: 'NuGet v3 HTTP metadata cache and Python pip download cache',
      paths: [
        path.join(localApp, 'NuGet', 'v3-cache'),
        path.join(localApp, 'pip', 'cache')
      ],
      defaultSelected: true
    },
    {
      id: 'leftover_updaters',
      category: 'Developer',
      name: 'Leftover App Updater Installers',
      description: 'Stale downloaded updater binaries (MarkText updater, msdownld.tmp)',
      paths: [
        path.join(localApp, 'marktext-updater'),
        'F:\\msdownld.tmp'
      ].filter((p) => fs.existsSync(p)),
      defaultSelected: true
    },
    {
      id: 'gradle_cache',
      category: 'Developer',
      name: 'Gradle Build Cache',
      description: 'Cached Android/JVM dependencies (~re-downloaded on next build)',
      paths: [path.join(home, '.gradle', 'caches')],
      defaultSelected: false,
      note: 'Optional: Android Studio will re-download needed artifacts on next build'
    }
  ];
}

async function getRecycleBinStats() {
  try {
    const data = await runPowerShellJson(`
      $shell = New-Object -ComObject Shell.Application
      $rb = $shell.NameSpace(0x0a)
      $items = $rb.Items()
      $sz = 0
      foreach ($i in $items) { $sz += [int64]$i.Size }
      @{ count = [int]$items.Count; bytes = [int64]$sz } | ConvertTo-Json -Compress
    `, 15000);
    return { bytes: Number(data.bytes) || 0, files: Number(data.count) || 0 };
  } catch {
    return { bytes: 0, files: 0 };
  }
}

async function scanCleanupTargets() {
  const defs = buildCleanupDefinitions();
  const excludedRoots = getOwnAndActiveNsisRoots();
  const [rbStats, runningBrowsers] = await Promise.all([
    getRecycleBinStats(),
    getRunningBrowserNames()
  ]);

  const browserProcMap = {
    firefox_cache: 'firefox',
    edge_cache: 'msedge',
    brave_cache: 'brave',
    opera_cache: 'opera',
    chrome_cache: 'chrome'
  };

  const items = [];
  let safeReclaimableBytes = 0;
  let inUseBytes = 0;
  let optionalBytes = 0;

  for (const def of defs) {
    let bytes = 0;
    let files = 0;
    let lockedBytes = 0;
    let lockedFiles = 0;
    const browserProc = browserProcMap[def.id];
    const browserOpen = Boolean(browserProc && runningBrowsers.has(browserProc));

    if (def.special === 'recycle_bin') {
      bytes = rbStats.bytes;
      files = rbStats.files;
    } else if (def.globDir && def.globPrefix) {
      if (fs.existsSync(def.globDir)) {
        try {
          for (const f of fs.readdirSync(def.globDir)) {
            if (f.toLowerCase().startsWith(def.globPrefix) && f.toLowerCase().endsWith('.db')) {
              const full = path.join(def.globDir, f);
              const st = fs.statSync(full);
              if (isFileLockedSync(full)) {
                lockedBytes += st.size;
                lockedFiles += 1;
              } else {
                bytes += st.size;
                files += 1;
              }
            }
          }
        } catch {}
      }
    } else {
      const shouldCheckLocks = def.category === 'System' || def.id === 'leftover_updaters' || browserOpen;
      const lockMinBytes = def.category === 'Browsers' ? 16384 : 0;
      for (const p of def.paths) {
        const st = getDirStatsSync(p, {
          excludedRoots,
          checkLocks: shouldCheckLocks,
          lockMinBytes
        });
        bytes += st.bytes;
        files += st.files;
        lockedBytes += st.lockedBytes;
        lockedFiles += st.lockedFiles;
      }
    }

    if (def.defaultSelected) {
      safeReclaimableBytes += bytes;
    } else {
      optionalBytes += bytes;
    }
    inUseBytes += lockedBytes;

    items.push({
      id: def.id,
      category: def.category,
      name: def.name,
      description: def.description,
      sizeMB: Number((bytes / (1024 * 1024)).toFixed(2)),
      lockedMB: Number((lockedBytes / (1024 * 1024)).toFixed(2)),
      fileCount: files,
      browserOpen,
      defaultSelected: def.defaultSelected,
      note: def.note || null
    });
  }

  const totalMB = Number((safeReclaimableBytes / (1024 * 1024)).toFixed(2));
  const inUseMB = Number((inUseBytes / (1024 * 1024)).toFixed(2));
  const optionalMB = Number((optionalBytes / (1024 * 1024)).toFixed(2));

  let status = 'optimal';
  let statusLabel = 'System Clean & Optimal';
  let statusMessage =
    inUseMB >= 10
      ? `No safe cleanup needed. ${inUseMB.toFixed(1)} MB is currently in use by open apps/browsers (use Hard Cleanup to close browsers & force clean).`
      : 'No cleanup needed right now. Your drives and caches are clean.';

  if (totalMB >= 250) {
    status = 'action_needed';
    statusLabel = 'Cleanup Recommended';
    statusMessage = `${totalMB >= 1024 ? (totalMB / 1024).toFixed(2) + ' GB' : totalMB.toFixed(1) + ' MB'} of unlocked temporary & cache files can be safely freed.`;
  } else if (totalMB >= 50) {
    status = 'moderate';
    statusLabel = 'Light Cleanup Available';
    statusMessage = `${totalMB.toFixed(1)} MB of safe cache files can be cleaned.`;
  }

  return {
    items,
    totalMB,
    inUseMB,
    optionalMB,
    runningBrowsers: Array.from(runningBrowsers),
    status,
    statusLabel,
    statusMessage,
    scannedAt: new Date().toISOString()
  };
}

async function runCleanupTargets(targetIds) {
  const defs = buildCleanupDefinitions();
  const excludedRoots = getOwnAndActiveNsisRoots();
  const idSet = new Set(targetIds);
  const results = [];
  let totalFreedBytes = 0;

  for (const def of defs) {
    if (!idSet.has(def.id)) continue;

    if (def.special === 'recycle_bin') {
      const before = await getRecycleBinStats();
      await runPowerShell('Clear-RecycleBin -Force -ErrorAction SilentlyContinue', 30000).catch(() => {});
      const after = await getRecycleBinStats();
      const freed = Math.max(0, before.bytes - after.bytes);
      totalFreedBytes += freed;
      results.push({
        id: def.id,
        name: def.name,
        freedMB: Number((freed / (1024 * 1024)).toFixed(2)),
        remainingMB: Number((after.bytes / (1024 * 1024)).toFixed(2))
      });
      continue;
    }

    if (def.globDir && def.globPrefix) {
      let before = 0;
      let after = 0;
      if (fs.existsSync(def.globDir)) {
        for (const f of fs.readdirSync(def.globDir)) {
          if (f.toLowerCase().startsWith(def.globPrefix) && f.toLowerCase().endsWith('.db')) {
            const full = path.join(def.globDir, f);
            try { before += fs.statSync(full).size; } catch {}
            try { fs.chmodSync(full, 0o666); fs.unlinkSync(full); } catch {}
            try { after += fs.statSync(full).size; } catch {}
          }
        }
      }
      const freed = Math.max(0, before - after);
      totalFreedBytes += freed;
      results.push({
        id: def.id,
        name: def.name,
        freedMB: Number((freed / (1024 * 1024)).toFixed(2)),
        remainingMB: Number((after / (1024 * 1024)).toFixed(2))
      });
      continue;
    }

    let before = 0;
    let after = 0;
    for (const p of def.paths) {
      before += getDirStatsSync(p, { excludedRoots }).bytes;
      clearDirContentsSync(p, { excludedRoots });
      // Remove empty leftover F:\msdownld.tmp itself
      if (p.toLowerCase().endsWith('msdownld.tmp')) {
        try { fs.rmSync(p, { recursive: true, force: true }); } catch {}
      }
      after += getDirStatsSync(p, { excludedRoots }).bytes;
    }
    const freed = Math.max(0, before - after);
    totalFreedBytes += freed;
    results.push({
      id: def.id,
      name: def.name,
      freedMB: Number((freed / (1024 * 1024)).toFixed(2)),
      remainingMB: Number((after / (1024 * 1024)).toFixed(2))
    });
  }

  return {
    results,
    totalFreedMB: Number((totalFreedBytes / (1024 * 1024)).toFixed(2)),
    timestamp: new Date().toISOString()
  };
}

async function runHardCleanup(opts = {}) {
  const { closeBrowsers = true, includeGradle = false, includeWindowsUpdate = false } = opts;
  let closedBrowsers = [];

  // 1. Close running browsers cleanly so 100% of locked browser caches release
  if (closeBrowsers) {
    try {
      const running = await getRunningBrowserNames();
      if (running.size > 0) {
        closedBrowsers = Array.from(running);
        await runPowerShell(
          'Get-Process chrome, msedge, firefox, brave, opera -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 1200',
          20000
        );
      }
    } catch {}
  }

  // 2. Clean all safe targets + optional Gradle cache using recursive per-file deleter
  const defs = buildCleanupDefinitions();
  const targetIds = defs
    .filter((d) => d.defaultSelected || (includeGradle && d.id === 'gradle_cache'))
    .map((d) => d.id);

  const cleanRes = await runCleanupTargets(targetIds);

  // 3. RAM Working-Set Clean
  let ramFreedMB = 0;
  try {
    const ramRes = await cleanRam();
    ramFreedMB = ramRes.freedMB || 0;
  } catch {}

  // 4. Admin-level extras if elevated (DNS flush + optional Windows Update download cache)
  let dnsFlushed = false;
  let wuOutput = '';
  try {
    const dns = await runAdminMaintenance('flush_dns');
    dnsFlushed = Boolean(dns.ok);
    if (includeWindowsUpdate && !dns.requiresAdmin) {
      const wu = await runAdminMaintenance('wu_cache');
      wuOutput = wu.output || '';
    }
  } catch {}

  return {
    results: cleanRes.results,
    totalFreedMB: cleanRes.totalFreedMB,
    closedBrowsers,
    ramFreedMB,
    dnsFlushed,
    wuOutput,
    timestamp: new Date().toISOString()
  };
}

async function getSystemOverview() {
  const script = String.raw`
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
$os = Get-CimInstance Win32_OperatingSystem
$cs = Get-CimInstance Win32_ComputerSystem
$cpu = Get-CimInstance Win32_Processor | Select-Object -First 1

$totalRamGB = [math]::Round($cs.TotalPhysicalMemory / 1GB, 2)
$freeRamGB = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
$usedRamGB = [math]::Round($totalRamGB - $freeRamGB, 2)
$ramPct = if ($totalRamGB -gt 0) { [math]::Round(($usedRamGB / $totalRamGB) * 100, 1) } else { 0 }

$uptime = (Get-Date) - $os.LastBootUpTime
$uptimeStr = "{0}d {1}h {2}m" -f [int]$uptime.TotalDays, $uptime.Hours, $uptime.Minutes

# Map partition drive letters to physical disk mediaType & health
$diskMap = @{}
try {
  $physDisks = Get-PhysicalDisk -ErrorAction SilentlyContinue
  $parts = Get-Partition -ErrorAction SilentlyContinue | Where-Object { $_.DriveLetter }
  foreach ($pt in $parts) {
    $dObj = Get-Disk -Number $pt.DiskNumber -ErrorAction SilentlyContinue
    $pMatch = $physDisks | Where-Object { $_.DeviceId -eq "$($pt.DiskNumber)" } | Select-Object -First 1
    $diskMap["$($pt.DriveLetter)"] = @{
      mediaType = if ($pMatch) { "$($pMatch.MediaType)" } else { "Unknown" }
      health = if ($pMatch) { "$($pMatch.HealthStatus)" } else { "OK" }
      model = if ($pMatch) { "$($pMatch.FriendlyName)" } else { "" }
    }
  }
} catch {}

$drives = @()
Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Used -ne $null -and $_.Free -ne $null } | ForEach-Object {
  $total = $_.Used + $_.Free
  if ($total -gt 0) {
    $letter = $_.Name
    $info = $diskMap[$letter]
    $drives += @{
      letter = $letter
      totalGB = [math]::Round($total / 1GB, 2)
      usedGB = [math]::Round($_.Used / 1GB, 2)
      freeGB = [math]::Round($_.Free / 1GB, 2)
      usedPercent = [math]::Round(($_.Used / $total) * 100, 1)
      mediaType = if ($info) { $info.mediaType } else { "Disk" }
      healthStatus = if ($info) { $info.health } else { "Healthy" }
      model = if ($info) { $info.model } else { "" }
    }
  }
}

# Temperatures: ACPI thermal zones + Disk reliability temperatures
$temps = @()
try {
  $tz = Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature -ErrorAction SilentlyContinue
  foreach ($t in $tz) {
    if ($t.CurrentTemperature -gt 2000) {
      $c = [math]::Round(($t.CurrentTemperature / 10.0) - 273.15, 1)
      if ($c -gt 0 -and $c -lt 125) {
        $temps += @{ label = "System Thermal Zone"; celsius = $c; source = "ACPI" }
      }
    }
  }
} catch {}
if ($temps.Count -eq 0) {
  try {
    $tzi = Get-CimInstance Win32_PerfFormattedData_Counters_ThermalZoneInformation -ErrorAction SilentlyContinue
    foreach ($t in $tzi) {
      if ($t.Temperature -gt 200) {
        $c = [math]::Round($t.Temperature - 273.15, 1)
        if ($c -gt 0 -and $c -lt 125) {
          $temps += @{ label = $t.Name; celsius = $c; source = "ThermalZone" }
        }
      }
    }
  } catch {}
}
try {
  Get-PhysicalDisk -ErrorAction SilentlyContinue | ForEach-Object {
    $rel = $_ | Get-StorageReliabilityCounter -ErrorAction SilentlyContinue
    if ($rel -and $rel.Temperature -gt 0 -and $rel.Temperature -lt 110) {
      $temps += @{ label = "$($_.FriendlyName) ($($_.MediaType))"; celsius = [int]$rel.Temperature; source = "SMART" }
    }
  }
} catch {}

# Power Plans
$plans = @()
$activeGuid = ""
$activeName = ""
$pOut = powercfg /list
foreach ($line in $pOut) {
  if ($line -match 'GUID:\s+([0-9a-fA-F-]+)\s+\((.+?)\)(\s+\*)?') {
    $g = $matches[1]
    $n = $matches[2]
    $isAct = [bool]$matches[3]
    if ($isAct) { $activeGuid = $g; $activeName = $n }
    $plans += @{ guid = $g; name = $n; active = $isAct }
  }
}

# Tweaks current state
$desk = Get-ItemProperty 'HKCU:\Control Panel\Desktop' -ErrorAction SilentlyContinue
$vfx = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\VisualEffects' -ErrorAction SilentlyContinue).VisualFXSetting
$classicMenu = Test-Path 'HKCU:\Software\Classes\CLSID\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\InprocServer32'
$syncAds = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' -Name 'ShowSyncProviderNotifications' -ErrorAction SilentlyContinue).ShowSyncProviderNotifications
$cdm = Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\ContentDeliveryManager' -ErrorAction SilentlyContinue
$tipsDisabled = ($syncAds -eq 0) -and ($cdm.SystemPaneSuggestionsEnabled -eq 0)

$out = @{
  isAdmin = $isAdmin
  hostname = $env:COMPUTERNAME
  osCaption = $os.Caption
  osVersion = $os.Version
  uptime = $uptimeStr
  cpuName = ($cpu.Name -replace '\s+', ' ').Trim()
  cpuCores = [int]$cpu.NumberOfCores
  cpuThreads = [int]$cpu.NumberOfLogicalProcessors
  cpuLoad = if ($null -ne $cpu.LoadPercentage) { [int]$cpu.LoadPercentage } else { 0 }
  ramTotalGB = $totalRamGB
  ramUsedGB = $usedRamGB
  ramFreeGB = $freeRamGB
  ramPercent = $ramPct
  drives = $drives
  temperatures = $temps
  powerPlan = @{
    activeGuid = $activeGuid
    activeName = $activeName
    plans = $plans
  }
  tweaks = @{
    menuShowDelay = if ($null -ne $desk.MenuShowDelay) { [int]$desk.MenuShowDelay } else { 400 }
    classicContextMenu = $classicMenu
    hungAppTimeout = if ($desk.HungAppTimeout) { [int]$desk.HungAppTimeout } else { 5000 }
    waitToKillAppTimeout = if ($desk.WaitToKillAppTimeout) { [int]$desk.WaitToKillAppTimeout } else { 20000 }
    lowLevelHooksTimeout = if ($desk.LowLevelHooksTimeout) { [int]$desk.LowLevelHooksTimeout } else { 2000 }
    timeoutsOptimized = ($desk.HungAppTimeout -eq '2000' -and $desk.WaitToKillAppTimeout -eq '3000')
    tipsDisabled = $tipsDisabled
    visualFxSetting = if ($null -ne $vfx) { [int]$vfx } else { 0 }
    smoothAnimationsProtected = ($vfx -ne 2)
  }
}
$out | ConvertTo-Json -Depth 6 -Compress
`;
  return runPowerShellJson(script, 30000);
}

async function applyMenuDelay(delayMs) {
  const safeVal = Math.max(0, Math.min(1000, Number(delayMs) || 0));
  const script = `
Set-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name 'MenuShowDelay' -Value '${safeVal}' -Type String
try {
  Set-ItemProperty -Path 'Registry::HKEY_USERS\\.DEFAULT\\Control Panel\\Desktop' -Name 'MenuShowDelay' -Value '${safeVal}' -Type String -ErrorAction SilentlyContinue
} catch {}
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class PulseSpi {
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool SystemParametersInfo(uint uiAction, uint uiParam, IntPtr pvParam, uint fWinIni);
}
"@
$ok = [PulseSpi]::SystemParametersInfo(0x006B, [uint32]${safeVal}, [IntPtr]::Zero, 3)
$verify = (Get-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name 'MenuShowDelay' -ErrorAction SilentlyContinue).MenuShowDelay
@{ applied = $ok; menuShowDelay = [int]$verify } | ConvertTo-Json -Compress
`;
  return runPowerShellJson(script, 15000);
}

async function toggleClassicContextMenu(enable) {
  const script = enable
    ? `
$key = 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}\\InprocServer32'
New-Item -Path $key -Force | Out-Null
Set-ItemProperty -Path $key -Name '(Default)' -Value '' -Type String
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }
@{ classicContextMenu = $true } | ConvertTo-Json -Compress
`
    : `
$root = 'HKCU:\\Software\\Classes\\CLSID\\{86ca1aa0-34aa-4e8b-a509-50c905bae2a2}'
if (Test-Path $root) { Remove-Item -Path $root -Recurse -Force -ErrorAction SilentlyContinue }
Stop-Process -Name explorer -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1
if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }
@{ classicContextMenu = $false } | ConvertTo-Json -Compress
`;
  return runPowerShellJson(script, 20000);
}

async function applyTimeouts(optimize) {
  const hung = optimize ? '2000' : '5000';
  const kill = optimize ? '3000' : '20000';
  const hook = optimize ? '2000' : '5000';
  const script = `
$p = 'HKCU:\\Control Panel\\Desktop'
Set-ItemProperty -Path $p -Name 'HungAppTimeout' -Value '${hung}' -Type String
Set-ItemProperty -Path $p -Name 'WaitToKillAppTimeout' -Value '${kill}' -Type String
Set-ItemProperty -Path $p -Name 'LowLevelHooksTimeout' -Value '${hook}' -Type String
@{ optimized = ${optimize ? '$true' : '$false'}; hungAppTimeout = ${hung}; waitToKillAppTimeout = ${kill} } | ConvertTo-Json -Compress
`;
  return runPowerShellJson(script, 15000);
}

async function toggleTipsAds(disable) {
  const v = disable ? 0 : 1;
  const script = `
Set-ItemProperty -Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'ShowSyncProviderNotifications' -Value ${v} -Type DWord -ErrorAction SilentlyContinue
$cdm = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\ContentDeliveryManager'
if (Test-Path $cdm) {
  foreach ($name in @('SubscribedContent-338389Enabled','SubscribedContent-310093Enabled','SubscribedContent-338388Enabled','SystemPaneSuggestionsEnabled','SoftLandingEnabled')) {
    Set-ItemProperty -Path $cdm -Name $name -Value ${v} -Type DWord -ErrorAction SilentlyContinue
  }
}
@{ tipsDisabled = ${disable ? '$true' : '$false'} } | ConvertTo-Json -Compress
`;
  return runPowerShellJson(script, 15000);
}

async function setPowerPlan(guid) {
  if (!/^[0-9a-fA-F-]+$/.test(guid)) throw new Error('Invalid Power Plan GUID');
  await runPowerShell(`powercfg /setactive ${guid}`, 15000);
  return { activeGuid: guid };
}

async function resetAllTweaks() {
  await applyMenuDelay(400);
  await applyTimeouts(false);
  await toggleTipsAds(false);
  await toggleClassicContextMenu(false);
  return { reset: true };
}

async function cleanRam() {
  const script = `
$osBefore = Get-CimInstance Win32_OperatingSystem
$freeBeforeMB = [math]::Round($osBefore.FreePhysicalMemory / 1KB, 1)

Add-Type @"
using System;
using System.Runtime.InteropServices;
public class PulseRam {
    [DllImport("psapi.dll")]
    public static extern bool EmptyWorkingSet(IntPtr hwProc);
}
"@

$trimmed = 0
Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
  try {
    if ($_.Handle -ne [IntPtr]::Zero -and $_.WorkingSet64 -gt 20MB) {
      if ([PulseRam]::EmptyWorkingSet($_.Handle)) { $trimmed++ }
    }
  } catch {}
}
Start-Sleep -Milliseconds 600
$osAfter = Get-CimInstance Win32_OperatingSystem
$freeAfterMB = [math]::Round($osAfter.FreePhysicalMemory / 1KB, 1)
$freedMB = [math]::Round([math]::Max(0, $freeAfterMB - $freeBeforeMB), 1)
@{ freeBeforeMB = $freeBeforeMB; freeAfterMB = $freeAfterMB; freedMB = $freedMB; processesTrimmed = $trimmed } | ConvertTo-Json -Compress
`;
  return runPowerShellJson(script, 25000);
}

async function scanTasks(customTargets = [], userWhitelist = []) {
  const targetSet = new Set([
    ...DEFAULT_UNNECESSARY_TARGETS,
    ...customTargets.map((s) => String(s).trim().toLowerCase().replace(/\.exe$/i, ''))
  ].filter(Boolean));

  const whiteSet = new Set(
    userWhitelist.map((s) => String(s).trim().toLowerCase().replace(/\.exe$/i, '')).filter(Boolean)
  );

  const raw = await runPowerShellJson(`
$procs = Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
  @{
    pid = [int]$_.Id
    name = "$($_.ProcessName)"
    ramMB = [math]::Round($_.WorkingSet64 / 1MB, 1)
    cpuSec = if ($null -ne $_.CPU) { [math]::Round($_.CPU, 1) } else { 0 }
    title = "$($_.MainWindowTitle)"
  }
}
@{ processes = $procs } | ConvertTo-Json -Depth 4 -Compress
`, 20000);

  const list = Array.isArray(raw.processes) ? raw.processes : [];
  const unnecessary = [];
  const userRunning = [];

  for (const p of list) {
    const low = p.name.toLowerCase();
    const isProtected = PROTECTED_PROCESSES.has(low) || whiteSet.has(low);
    const isTarget = !isProtected && targetSet.has(low);
    if (isTarget) {
      unnecessary.push({ ...p, reason: 'Background updater / non-essential helper' });
    }
    if (!PROTECTED_PROCESSES.has(low) && p.ramMB >= 5) {
      userRunning.push({
        ...p,
        whitelisted: whiteSet.has(low),
        isTarget
      });
    }
  }

  userRunning.sort((a, b) => b.ramMB - a.ramMB);
  unnecessary.sort((a, b) => b.ramMB - a.ramMB);

  return {
    unnecessary,
    userRunning: userRunning.slice(0, 40),
    defaultTargets: DEFAULT_UNNECESSARY_TARGETS,
    protectedCount: PROTECTED_PROCESSES.size
  };
}

async function killTasks(pids = [], userWhitelist = []) {
  if (!Array.isArray(pids) || pids.length === 0) {
    return { killedCount: 0, freedMB: 0, skipped: [] };
  }
  const safePids = pids.map((n) => parseInt(n, 10)).filter((n) => Number.isInteger(n) && n > 4);
  if (safePids.length === 0) return { killedCount: 0, freedMB: 0, skipped: [] };

  const whiteSet = new Set(userWhitelist.map((s) => String(s).trim().toLowerCase().replace(/\.exe$/i, '')));
  const protectedArr = [...PROTECTED_PROCESSES, ...whiteSet];
  const protJson = JSON.stringify(protectedArr);
  const pidList = safePids.join(',');

  const script = `
$protected = '${protJson.replace(/'/g, "''")}' | ConvertFrom-Json
$killed = 0
$freedBytes = 0
$skipped = @()
foreach ($id in @(${pidList})) {
  $proc = Get-Process -Id $id -ErrorAction SilentlyContinue
  if (-not $proc) { continue }
  $low = $proc.ProcessName.ToLower()
  if ($protected -contains $low) {
    $skipped += "$($proc.ProcessName) (Protected)"
    continue
  }
  try {
    $mem = [int64]$proc.WorkingSet64
    Stop-Process -Id $id -Force -ErrorAction Stop
    $killed++
    $freedBytes += $mem
  } catch {
    $skipped += "$($proc.ProcessName) (Access Denied / Admin needed)"
  }
}
@{
  killedCount = $killed
  freedMB = [math]::Round($freedBytes / 1MB, 1)
  skipped = $skipped
} | ConvertTo-Json -Compress
`;
  return runPowerShellJson(script, 20000);
}

async function listStartupItems() {
  const script = `
$items = @()
function Read-RunScope($scopeName, $runPath, $approvedPath) {
  $runObj = Get-ItemProperty -Path $runPath -ErrorAction SilentlyContinue
  $appObj = Get-ItemProperty -Path $approvedPath -ErrorAction SilentlyContinue
  if (-not $runObj) { return }
  $runObj.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object {
    $n = $_.Name
    $cmd = "$($_.Value)"
    $enabled = $true
    if ($appObj -and $appObj.PSObject.Properties[$n]) {
      $bytes = $appObj.$n
      if ($bytes -is [byte[]] -and $bytes.Length -gt 0) {
        $enabled = ($bytes[0] -eq 2 -or $bytes[0] -eq 6)
      }
    }
    $script:items += @{
      name = $n
      command = $cmd
      scope = $scopeName
      enabled = $enabled
      requiresAdmin = ($scopeName -eq 'HKLM')
    }
  }
}
Read-RunScope 'HKCU' 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run'
Read-RunScope 'HKLM' 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run'
@{ items = $items } | ConvertTo-Json -Depth 4 -Compress
`;
  return runPowerShellJson(script, 15000);
}

async function toggleStartupItem(name, scope, enable) {
  if (!name || (scope !== 'HKCU' && scope !== 'HKLM')) {
    throw new Error('Invalid startup item parameters');
  }
  const safeName = String(name).replace(/'/g, "''");
  const basePath = scope === 'HKLM'
    ? 'HKLM:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run'
    : 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run';
  const firstByte = enable ? '0x02' : '0x03';
  const script = `
try {
  if (-not (Test-Path '${basePath}')) { New-Item -Path '${basePath}' -Force | Out-Null }
  [byte[]]$val = @(${firstByte},0,0,0,0,0,0,0,0,0,0,0)
  Set-ItemProperty -Path '${basePath}' -Name '${safeName}' -Value $val -Type Binary -ErrorAction Stop
  @{ ok = $true; enabled = ${enable ? '$true' : '$false'} } | ConvertTo-Json -Compress
} catch {
  @{ ok = $false; error = $_.Exception.Message; requiresAdmin = ($scope -eq 'HKLM') } | ConvertTo-Json -Compress
}
`;
  return runPowerShellJson(script, 15000);
}

async function scanLargeJunk(drives = ['C'], minSizeMB = 50) {
  const minBytes = Math.max(10, Number(minSizeMB) || 50) * 1024 * 1024;
  const junkExts = new Set(['.tmp', '.log', '.bak', '.dmp', '.old', '.chk']);
  const installerExts = new Set(['.exe', '.msi', '.msix']);
  const skipDirs = new Set([
    'windows', 'program files', 'program files (x86)', 'programdata',
    '$recycle.bin', 'system volume information', 'node_modules', '.git',
    'recovery', 'msocache', 'perflogs'
  ]);

  const results = [];
  const maxResults = 120;

  for (const rawLetter of drives) {
    const letter = String(rawLetter).replace(/[^A-Za-z]/g, '').toUpperCase();
    if (!letter) continue;
    const root = `${letter}:\\`;
    if (!fs.existsSync(root)) continue;

    const stack = [{ dir: root, depth: 0 }];
    while (stack.length > 0 && results.length < maxResults) {
      const { dir, depth } = stack.pop();
      if (depth > 5) continue;
      let entries;
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const entry of entries) {
        if (entry.isSymbolicLink()) continue;
        const full = path.join(dir, entry.name);
        const lowName = entry.name.toLowerCase();

        if (entry.isDirectory()) {
          if (skipDirs.has(lowName)) continue;
          if (full.toLowerCase().includes('\\appdata\\local\\programs')) continue;
          if (full.toLowerCase().includes('\\appdata\\roaming')) continue;
          stack.push({ dir: full, depth: depth + 1 });
        } else if (entry.isFile()) {
          const ext = path.extname(lowName);
          const inDownloadsOrRoot = depth <= 1 || full.toLowerCase().includes('\\downloads\\') || lowName.includes('setup') || lowName.includes('installer');
          const isCandidate = junkExts.has(ext) || (installerExts.has(ext) && inDownloadsOrRoot);
          if (!isCandidate) continue;
          try {
            const st = fs.statSync(full);
            if (st.size >= minBytes) {
              results.push({
                path: full,
                name: entry.name,
                drive: letter,
                ext,
                category: installerExts.has(ext) ? 'Installer' : 'Log/Temp',
                sizeMB: Number((st.size / (1024 * 1024)).toFixed(2)),
                modified: st.mtime.toISOString()
              });
            }
          } catch {}
        }
      }
    }
  }

  results.sort((a, b) => b.sizeMB - a.sizeMB);
  return { files: results, totalMB: Number(results.reduce((a, b) => a + b.sizeMB, 0).toFixed(2)) };
}

async function deleteSelectedFiles(paths = []) {
  let deletedCount = 0;
  let freedBytes = 0;
  const failed = [];
  for (const p of paths) {
    if (typeof p !== 'string' || !p.trim()) continue;
    const low = p.toLowerCase();
    if (low.startsWith('c:\\windows\\') || low.startsWith('c:\\program files')) {
      failed.push({ path: p, reason: 'Protected system path' });
      continue;
    }
    try {
      const st = fs.statSync(p);
      fs.rmSync(p, { force: true });
      deletedCount += 1;
      freedBytes += st.size;
    } catch (err) {
      failed.push({ path: p, reason: err.message });
    }
  }
  return {
    deletedCount,
    freedMB: Number((freedBytes / (1024 * 1024)).toFixed(2)),
    failed
  };
}

async function runAdminMaintenance(action, payload = {}) {
  const adminCheck = await runPowerShellJson(`
    $isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
    @{ isAdmin = $isAdmin } | ConvertTo-Json -Compress
  `, 10000);

  if (!adminCheck.isAdmin) {
    return { ok: false, requiresAdmin: true, output: 'This action requires Administrator privileges. Click "Restart as Admin" in the top bar.' };
  }

  if (action === 'flush_dns') {
    const r = await runPowerShell('ipconfig /flushdns', 20000);
    return { ok: r.code === 0, output: r.stdout || r.stderr };
  }

  if (action === 'wu_cache') {
    const r = await runPowerShell(`
      $path = 'C:\\Windows\\SoftwareDistribution\\Download'
      $before = (Get-ChildItem $path -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
      Stop-Service -Name wuauserv, bits -Force -ErrorAction SilentlyContinue
      Get-ChildItem $path -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
      Start-Service -Name wuauserv, bits -ErrorAction SilentlyContinue
      $after = (Get-ChildItem $path -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
      $freed = [math]::Round((($before - $after) / 1MB), 2)
      Write-Output "Windows Update Download cache cleaned. Freed: $freed MB"
    `, 60000);
    return { ok: true, output: r.stdout || r.stderr };
  }

  if (action === 'optimize_drive') {
    const letter = String(payload.drive || 'C').replace(/[^A-Za-z]/g, '').toUpperCase();
    const isSsd = String(payload.mediaType || '').toUpperCase() === 'SSD';
    const flag = isSsd ? '-ReTrim' : '-Defrag';
    const r = await runPowerShell(`Optimize-Volume -DriveLetter ${letter} ${flag} -Verbose 4>&1 | Out-String`, 180000);
    return { ok: r.code === 0, output: r.stdout || r.stderr || `Optimized drive ${letter}: (${isSsd ? 'TRIM' : 'Defrag'})` };
  }

  if (action === 'dism_sfc') {
    const r = await runPowerShell(`
      Write-Output "Running DISM CheckHealth..."
      DISM /Online /Cleanup-Image /CheckHealth
      Write-Output "Running SFC /scannow..."
      sfc /scannow
    `, 300000);
    return { ok: r.code === 0, output: r.stdout || r.stderr };
  }

  if (action === 'restore_point') {
    const r = await runPowerShell(`
      Enable-ComputerRestore -Drive 'C:\\' -ErrorAction SilentlyContinue
      Checkpoint-Computer -Description 'PulseTune Safety Point' -RestorePointType 'MODIFY_SETTINGS' -ErrorAction Stop
      Write-Output "System Restore Point 'PulseTune Safety Point' created successfully."
    `, 90000);
    return { ok: r.code === 0, output: r.stdout || r.stderr };
  }

  throw new Error(`Unknown admin action: ${action}`);
}

module.exports = {
  getSystemOverview,
  scanCleanupTargets,
  runCleanupTargets,
  runHardCleanup,
  applyMenuDelay,
  toggleClassicContextMenu,
  applyTimeouts,
  toggleTipsAds,
  setPowerPlan,
  resetAllTweaks,
  cleanRam,
  scanTasks,
  killTasks,
  listStartupItems,
  toggleStartupItem,
  scanLargeJunk,
  deleteSelectedFiles,
  runAdminMaintenance,
  runPowerShell,
  runPowerShellJson
};
