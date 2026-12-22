const { app, BrowserWindow, ipcMain, nativeTheme, shell, dialog, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const optimizer = require('./optimizer.cjs');
const updater = require('./updater.cjs');
const uninstaller = require('./uninstaller.cjs');

// Required on Windows so native desktop Toast Notifications display "PulseTune" cleanly
app.setAppUserModelId('com.nihartechnologies.pulsetune');

let mainWindow = null;
let lastNotifiedVersion = null;
let updateCheckTimer = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1024,
    minHeight: 680,
    title: 'PulseTune — NIHAR TECHNOLOGIES',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0b1120' : '#f4f7fb',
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
          icon: path.join(__dirname, '..', 'build', 'icon.png')
        });
        toast.on('click', () => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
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

app.whenReady().then(() => {
  createWindow();

  // Check GitHub Releases automatically 6s after launch, then every 4 hours
  setTimeout(() => runBackgroundUpdateCheck(true), 6000);
  updateCheckTimer = setInterval(() => runBackgroundUpdateCheck(true), 4 * 60 * 60 * 1000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (updateCheckTimer) clearInterval(updateCheckTimer);
  if (process.platform !== 'darwin') app.quit();
});

// IPC Handlers
ipcMain.handle('system:overview', () => optimizer.getSystemOverview());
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

// Deep App Uninstaller IPC Handlers
ipcMain.handle('uninstaller:list', () => uninstaller.listInstalledApps());
ipcMain.handle('uninstaller:runStandard', (_e, appItem) => uninstaller.runStandardUninstaller(appItem));
ipcMain.handle('uninstaller:scanLeftovers', (_e, appItem) => uninstaller.scanAppLeftovers(appItem));
ipcMain.handle('uninstaller:purgeLeftovers', (_e, payload) => uninstaller.purgeAppLeftovers(payload));

// Updater IPC Handlers
ipcMain.handle('updater:check', async () => {
  const info = await updater.checkForUpdates(app.getVersion());
  if (info.updateAvailable && lastNotifiedVersion !== info.latestVersion && Notification.isSupported()) {
    lastNotifiedVersion = info.latestVersion;
    const toast = new Notification({
      title: `PulseTune v${info.latestVersion} Update Available`,
      body: `New release found on GitHub. Click here to download & install now.`,
      icon: path.join(__dirname, '..', 'build', 'icon.png')
    });
    toast.on('click', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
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
    app.quit();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});
