const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pulseApi', {
  getOverview: () => ipcRenderer.invoke('system:overview'),
  scanCleanup: () => ipcRenderer.invoke('cleanup:scan'),
  runCleanup: (ids) => ipcRenderer.invoke('cleanup:run', ids),
  runHardCleanup: (opts) => ipcRenderer.invoke('cleanup:hard', opts),
  applyMenuDelay: (ms) => ipcRenderer.invoke('tweaks:menuDelay', ms),
  toggleClassicMenu: (enable) => ipcRenderer.invoke('tweaks:classicMenu', enable),
  applyTimeouts: (optimize) => ipcRenderer.invoke('tweaks:timeouts', optimize),
  toggleTipsAds: (disable) => ipcRenderer.invoke('tweaks:tipsAds', disable),
  setPowerPlan: (guid) => ipcRenderer.invoke('tweaks:powerPlan', guid),
  resetAllTweaks: () => ipcRenderer.invoke('tweaks:resetAll'),
  cleanRam: () => ipcRenderer.invoke('ram:clean'),
  scanTasks: (customTargets, whitelist) => ipcRenderer.invoke('tasks:scan', { customTargets, whitelist }),
  killTasks: (pids, whitelist) => ipcRenderer.invoke('tasks:kill', { pids, whitelist }),
  listStartup: () => ipcRenderer.invoke('startup:list'),
  toggleStartup: (name, scope, enable) => ipcRenderer.invoke('startup:toggle', { name, scope, enable }),
  scanLargeJunk: (drives, minSizeMB) => ipcRenderer.invoke('largefiles:scan', { drives, minSizeMB }),
  deleteSelectedFiles: (paths) => ipcRenderer.invoke('largefiles:delete', paths),
  runAdminAction: (action, payload) => ipcRenderer.invoke('admin:action', { action, payload }),
  listInstalledApps: () => ipcRenderer.invoke('uninstaller:list'),
  runStandardUninstaller: (appItem) => ipcRenderer.invoke('uninstaller:runStandard', appItem),
  scanAppLeftovers: (appItem) => ipcRenderer.invoke('uninstaller:scanLeftovers', appItem),
  purgeAppLeftovers: (payload) => ipcRenderer.invoke('uninstaller:purgeLeftovers', payload),
  getTheme: () => ipcRenderer.invoke('theme:get'),
  setTheme: (mode) => ipcRenderer.invoke('theme:set', mode),
  onSystemThemeUpdated: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('theme:system-updated', handler);
    return () => ipcRenderer.removeListener('theme:system-updated', handler);
  },
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  exportReport: (format, content) => ipcRenderer.invoke('app:exportReport', { format, content }),
  relaunchAdmin: () => ipcRenderer.invoke('app:relaunchAdmin'),
  getVersion: () => ipcRenderer.invoke('app:version'),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadAndInstallUpdate: (asset, checksumUrl) => ipcRenderer.invoke('updater:download', { asset, checksumUrl }),
  onUpdateStatus: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('updater:status', handler);
    return () => ipcRenderer.removeListener('updater:status', handler);
  },
  onOpenUpdateDialog: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('updater:open-dialog', handler);
    return () => ipcRenderer.removeListener('updater:open-dialog', handler);
  },
  onUpdateProgress: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('updater:progress', handler);
    return () => ipcRenderer.removeListener('updater:progress', handler);
  }
});
