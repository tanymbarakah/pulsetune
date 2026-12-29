const { app, BrowserWindow, ipcMain, nativeTheme, shell, dialog, Notification, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const optimizer = require('./optimizer.cjs');
const updater = require('./updater.cjs');
const uninstaller = require('./uninstaller.cjs');
const proTools = require('./proTools.cjs');

// Required on Windows so native desktop Toast Notifications display "PulseTune" cleanly
app.setAppUserModelId('com.nihartechnologies.pulsetune');

let mainWindow = null;
let tray = null;
let isQuitting = false;
let minimizeToTray = true;
let lastNotifiedVersion = null;
let updateCheckTimer = null;

function getIconPath() {
  return path.join(__dirname, '..', 'build', 'icon.png');
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function setupTray() {
  if (tray) return;
  try {
    const icon = nativeImage.createFromPath(getIconPath()).resize({ width: 16, height: 16 });
    tray = new Tray(icon);
    tray.setToolTip('PulseTune — System Performance & Maintenance');

    const contextMenu = Menu.buildFromTemplate([
      { label: 'Open PulseTune', click: () => showMainWindow() },
      { type: 'separator' },
      {
        label: 'Quick Safe Cleanup',
        click: async () => {
          try {
            const scan = await optimizer.scanCleanupTargets();
            const ids = scan.items.filter((i) => i.defaultSelected).map((i) => i.id);
            const res = await optimizer.runCleanupTargets(ids);
            if (Notification.isSupported()) {
              new Notification({
                title: 'PulseTune Quick Cleanup',
                body: `Permanently freed ${res.totalFreedMB} MB of temporary & cache files.`,
                icon: getIconPath()
              }).show();
            }
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('tray:action-complete', { type: 'cleanup', freedMB: res.totalFreedMB });
            }
          } catch {}
        }
      },
      {
        label: 'Clean RAM Now',
        click: async () => {
          try {
            const res = await optimizer.cleanRam();
            if (Notification.isSupported()) {
              new Notification({
                title: 'PulseTune RAM Boost',
                body: `Freed +${res.freedMB} MB RAM (${res.processesTrimmed} processes trimmed).`,
                icon: getIconPath()
              }).show();
            }
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('tray:action-complete', { type: 'ram', freedMB: res.freedMB });
            }
          } catch {}
        }
      },
      {
        label: 'Check for Updates',
        click: () => {
          showMainWindow();
          runBackgroundUpdateCheck(false).then((info) => {
            if (info && mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send('updater:open-dialog', info);
            }
          });
        }
      },
      { type: 'separator' },
      {
        label: 'Quit PulseTune',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]);

    tray.setContextMenu(contextMenu);
    tray.on('double-click', () => showMainWindow());
    tray.on('click', () => showMainWindow());
  } catch {}
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 1060,
    minHeight: 700,
    title: 'PulseTune',
    icon: getIconPath(),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0d1118' : '#e8edf5',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Enforce clean "PulseTune" window title (never appends company suffix)
  mainWindow.on('page-title-updated', (e) => {
    e.preventDefault();
    mainWindow.setTitle('PulseTune');
  });

  // Minimize to System Tray on close when enabled
  mainWindow.on('close', (event) => {
    if (!isQuitting && minimizeToTray && tray) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  nativeTheme.on('updated', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('theme:system-updated', {
        shouldUseDarkColors: nativeTheme.shouldUseDarkColors,
        themeSource: nativeTheme.themeSource
      });
    }
  });
}

async function runBackgroundUpdateCheck(notifyDesktop = true) {
  try {
    const info = await updater.checkForUpdates(app.getVersion());
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('updater:status', info);
    }
    if (info.updateAvailable && notifyDesktop && lastNotifiedVersion !== info.latestVersion) {
      lastNotifiedVersion = info.latestVersion;
      if (Notification.isSupported()) {
        const toast = new Notification({
          title: `PulseTune v${info.latestVersion} Update Available`,
          body: `A new release is available on GitHub (current: v${info.currentVersion}). Click to update directly.`,
          icon: getIconPath()
        });
        toast.on('click', () => {
          showMainWindow();
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('updater:open-dialog', info);
          }
        });
        toast.show();
      }
    }
    return info;
  } catch {
    return null;
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });

  app.whenReady().then(() => {
    setupTray();
    createWindow();

    // Check GitHub Releases automatically 6s after launch, then every 4 hours
    setTimeout(() => runBackgroundUpdateCheck(true), 6000);
    updateCheckTimer = setInterval(() => runBackgroundUpdateCheck(true), 4 * 60 * 60 * 1000);

    app.on('activate', () => {
      showMainWindow();
    });
  });
}

app.on('before-quit', () => {
  isQuitting = true;
  if (updateCheckTimer) clearInterval(updateCheckTimer);
});

app.on('window-all-closed', () => {
  if (!minimizeToTray && process.platform !== 'darwin') {
    app.quit();
  }
});

// Core Optimizer IPC Handlers
ipcMain.handle('system:overview', () => optimizer.getSystemOverview());
ipcMain.handle('system:liveTelemetry', () => proTools.getLiveTelemetry());
ipcMain.handle('cleanup:scan', () => optimizer.scanCleanupTargets());
ipcMain.handle('cleanup:run', (_e, ids) => optimizer.runCleanupTargets(ids));
ipcMain.handle('cleanup:hard', (_e, opts) => optimizer.runHardCleanup(opts));
ipcMain.handle('tweaks:menuDelay', (_e, ms) => optimizer.applyMenuDelay(ms));
ipcMain.handle('tweaks:classicMenu', (_e, enable) => optimizer.toggleClassicContextMenu(enable));
ipcMain.handle('tweaks:timeouts', (_e, opt) => optimizer.applyTimeouts(opt));
ipcMain.handle('tweaks:tipsAds', (_e, disable) => optimizer.toggleTipsAds(disable));
ipcMain.handle('tweaks:powerPlan', (_e, guid) => optimizer.setPowerPlan(guid));
ipcMain.handle('tweaks:resetAll', () => optimizer.resetAllTweaks());
ipcMain.handle('ram:clean', () => optimizer.cleanRam());
ipcMain.handle('tasks:scan', (_e, args) => optimizer.scanTasks(args?.customTargets || [], args?.whitelist || []));
ipcMain.handle('tasks:kill', (_e, args) => optimizer.killTasks(args?.pids || [], args?.whitelist || []));
ipcMain.handle('startup:list', () => optimizer.listStartupItems());
ipcMain.handle('startup:toggle', (_e, args) => optimizer.toggleStartupItem(args.name, args.scope, args.enable));
ipcMain.handle('largefiles:scan', (_e, args) => optimizer.scanLargeJunk(args?.drives || ['C'], args?.minSizeMB || 50));
ipcMain.handle('largefiles:delete', (_e, paths) => optimizer.deleteSelectedFiles(paths));
ipcMain.handle('admin:action', (_e, args) => optimizer.runAdminMaintenance(args.action, args.payload));

// Deep App Uninstaller + AppX Bloatware IPC Handlers
ipcMain.handle('uninstaller:list', () => uninstaller.listInstalledApps());
ipcMain.handle('uninstaller:runStandard', (_e, appItem) => uninstaller.runStandardUninstaller(appItem));
ipcMain.handle('uninstaller:scanLeftovers', (_e, appItem) => uninstaller.scanAppLeftovers(appItem));
ipcMain.handle('uninstaller:purgeLeftovers', (_e, payload) => uninstaller.purgeAppLeftovers(payload));
ipcMain.handle('appx:list', () => proTools.listAppxApps());
ipcMain.handle('appx:remove', (_e, pkg) => proTools.removeAppxApp(pkg));

// Pro Tools IPC Handlers (Storage, Duplicates, Empty/Shortcuts, Services, Privacy, Context Menu, Network, Hardware, Focus Boost)
ipcMain.handle('storage:analyze', (_e, targetDir) => proTools.analyzeFolderSpace(targetDir));
ipcMain.handle('storage:duplicates', (_e, args) => proTools.scanDuplicateFiles(args?.drives || ['D'], args?.minSizeMB || 5));
ipcMain.handle('storage:emptyScan', (_e, drives) => proTools.scanEmptyAndShortcuts(drives || ['C', 'D']));
ipcMain.handle('storage:emptyDelete', (_e, args) => proTools.deleteEmptyAndShortcuts(args?.folders || [], args?.shortcuts || []));
ipcMain.handle('services:list', () => proTools.listCuratedServices());
ipcMain.handle('services:set', (_e, args) => proTools.setServiceMode(args.name, args.mode));
ipcMain.handle('privacy:get', () => proTools.getPrivacySettings());
ipcMain.handle('privacy:set', (_e, args) => proTools.setPrivacySetting(args.key, args.enable));
ipcMain.handle('contextMenu:list', () => proTools.listContextMenuHandlers());
ipcMain.handle('contextMenu:toggle', (_e, args) => proTools.toggleContextMenuHandler(args.path, args.enable));
ipcMain.handle('network:status', () => proTools.getNetworkStatus());
ipcMain.handle('network:setDns', (_e, args) => proTools.setAdapterDns(args.ifIndex, args.preset));
ipcMain.handle('network:ping', (_e, host) => proTools.runPingTest(host));
ipcMain.handle('network:reset', () => proTools.resetNetworkStack());
ipcMain.handle('hardware:details', () => proTools.getHardwareDetails());
ipcMain.handle('boost:toggle', (_e, args) => proTools.toggleFocusBoost(args));

// System Tray Settings IPC
ipcMain.handle('tray:setMinimize', (_e, enabled) => {
  minimizeToTray = Boolean(enabled);
  return { minimizeToTray };
});
ipcMain.handle('tray:getMinimize', () => ({ minimizeToTray }));
ipcMain.handle('app:quit', () => {
  isQuitting = true;
  app.quit();
});

// Updater IPC Handlers
ipcMain.handle('updater:check', async () => {
  const info = await updater.checkForUpdates(app.getVersion());
  if (info.updateAvailable && lastNotifiedVersion !== info.latestVersion && Notification.isSupported()) {
    lastNotifiedVersion = info.latestVersion;
    const toast = new Notification({
      title: `PulseTune v${info.latestVersion} Update Available`,
      body: `New release found on GitHub. Click here to download & install now.`,
      icon: getIconPath()
    });
    toast.on('click', () => {
      showMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('updater:open-dialog', info);
      }
    });
    toast.show();
  }
  return info;
});

ipcMain.handle('updater:download', async (_e, { asset, checksumUrl }) => {
  return updater.downloadAndInstallUpdate({
    asset,
    checksumUrl,
    currentVersion: app.getVersion(),
    onProgress: (progress) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('updater:progress', progress);
      }
    },
    onBeforeQuit: () => {
      isQuitting = true;
      app.quit();
    }
  });
});

ipcMain.handle('app:version', () => app.getVersion());

ipcMain.handle('theme:get', () => ({
  shouldUseDarkColors: nativeTheme.shouldUseDarkColors,
  themeSource: nativeTheme.themeSource
}));

ipcMain.handle('theme:set', (_e, mode) => {
  if (mode === 'system' || mode === 'light' || mode === 'dark') {
    nativeTheme.themeSource = mode;
  }
  return {
    shouldUseDarkColors: nativeTheme.shouldUseDarkColors,
    themeSource: nativeTheme.themeSource
  };
});

ipcMain.handle('app:openExternal', async (_e, url) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('mailto:'))) {
    await shell.openExternal(url);
    return { ok: true };
  }
  return { ok: false };
});

ipcMain.handle('app:exportReport', async (_e, { format, content }) => {
  const ext = format === 'json' ? 'json' : 'txt';
  const defaultName = `PulseTune-Report-${new Date().toISOString().slice(0, 10)}.${ext}`;
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export PulseTune Optimization Report',
    defaultPath: path.join(app.getPath('documents'), defaultName),
    filters: [{ name: ext.toUpperCase() + ' Files', extensions: [ext] }]
  });
  if (canceled || !filePath) return { canceled: true };
  fs.writeFileSync(filePath, content, 'utf8');
  return { canceled: false, filePath };
});

ipcMain.handle('app:relaunchAdmin', async () => {
  try {
    const exePath = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
    const isPackaged = app.isPackaged;
    const args = isPackaged ? '' : `"${app.getAppPath()}"`;
    const psCmd = args
      ? `Start-Process -FilePath '${exePath.replace(/'/g, "''")}' -ArgumentList '${args.replace(/'/g, "''")}' -Verb RunAs`
      : `Start-Process -FilePath '${exePath.replace(/'/g, "''")}' -Verb RunAs`;
    await optimizer.runPowerShell(psCmd, 20000);
    isQuitting = true;
    app.quit();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});
