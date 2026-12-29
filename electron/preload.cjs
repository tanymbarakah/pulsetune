const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pulseApi', {
  getOverview: () => ipcRenderer.invoke('system:overview'),
  getLiveTelemetry: () => ipcRenderer.invoke('system:liveTelemetry'),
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

  // Deep Uninstaller & AppX Bloatware
  listInstalledApps: () => ipcRenderer.invoke('uninstaller:list'),
  runStandardUninstaller: (appItem) => ipcRenderer.invoke('uninstaller:runStandard', appItem),
  scanAppLeftovers: (appItem) => ipcRenderer.invoke('uninstaller:scanLeftovers', appItem),
  purgeAppLeftovers: (payload) => ipcRenderer.invoke('uninstaller:purgeLeftovers', payload),
  listAppxApps: () => ipcRenderer.invoke('appx:list'),
  removeAppxApp: (packageFullName) => ipcRenderer.invoke('appx:remove', packageFullName),

  // Pro Tools (Storage, Duplicates, Empty/Shortcuts, Services, Privacy, Context Menu, Network, Hardware, Focus Boost)
  analyzeFolderSpace: (targetDir) => ipcRenderer.invoke('storage:analyze', targetDir),
  scanDuplicateFiles: (drives, minSizeMB) => ipcRenderer.invoke('storage:duplicates', { drives, minSizeMB }),
  scanEmptyAndShortcuts: (drives) => ipcRenderer.invoke('storage:emptyScan', drives),
  deleteEmptyAndShortcuts: (folders, shortcuts) => ipcRenderer.invoke('storage:emptyDelete', { folders, shortcuts }),
  listCuratedServices: () => ipcRenderer.invoke('services:list'),
  setServiceMode: (name, mode) => ipcRenderer.invoke('services:set', { name, mode }),
  getPrivacySettings: () => ipcRenderer.invoke('privacy:get'),
  setPrivacySetting: (key, enable) => ipcRenderer.invoke('privacy:set', { key, enable }),
  listContextMenuHandlers: () => ipcRenderer.invoke('contextMenu:list'),
  toggleContextMenuHandler: (regPath, enable) => ipcRenderer.invoke('contextMenu:toggle', { path: regPath, enable }),
  getNetworkStatus: () => ipcRenderer.invoke('network:status'),
  setAdapterDns: (ifIndex, preset) => ipcRenderer.invoke('network:setDns', { ifIndex, preset }),
  runPingTest: (host) => ipcRenderer.invoke('network:ping', host),
  resetNetworkStack: () => ipcRenderer.invoke('network:reset'),
  getHardwareDetails: () => ipcRenderer.invoke('hardware:details'),
  toggleFocusBoost: (args) => ipcRenderer.invoke('boost:toggle', args),

  // Tray & App lifecycle
  setMinimizeToTray: (enabled) => ipcRenderer.invoke('tray:setMinimize', enabled),
  getMinimizeToTray: () => ipcRenderer.invoke('tray:getMinimize'),
  quitApp: () => ipcRenderer.invoke('app:quit'),
  onTrayActionComplete: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on('tray:action-complete', handler);
    return () => ipcRenderer.removeListener('tray:action-complete', handler);
  },

  // Theme & Updates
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
