export type ThemeMode = 'system' | 'light' | 'dark';

export interface DriveInfo {
  letter: string;
  totalGB: number;
  usedGB: number;
  freeGB: number;
  usedPercent: number;
  mediaType: string;
  healthStatus: string;
  model: string;
}

export interface TempReading {
  label: string;
  celsius: number;
  source: string;
}

export interface PowerPlanItem {
  guid: string;
  name: string;
  active: boolean;
}

export interface SystemOverview {
  isAdmin: boolean;
  hostname: string;
  osCaption: string;
  osVersion: string;
  uptime: string;
  cpuName: string;
  cpuCores: number;
  cpuThreads: number;
  cpuLoad: number;
  ramTotalGB: number;
  ramUsedGB: number;
  ramFreeGB: number;
  ramPercent: number;
  drives: DriveInfo[];
  temperatures: TempReading[];
  powerPlan: {
    activeGuid: string;
    activeName: string;
    plans: PowerPlanItem[];
  };
  tweaks: {
    menuShowDelay: number;
    classicContextMenu: boolean;
    hungAppTimeout: number;
    waitToKillAppTimeout: number;
    lowLevelHooksTimeout: number;
    timeoutsOptimized: boolean;
    tipsDisabled: boolean;
    visualFxSetting: number;
    smoothAnimationsProtected: boolean;
  };
}

export interface CleanupItem {
  id: string;
  category: 'System' | 'Browsers' | 'Developer';
  name: string;
  description: string;
  sizeMB: number;
  lockedMB: number;
  fileCount: number;
  browserOpen?: boolean;
  defaultSelected: boolean;
  note: string | null;
}

export interface CleanupScanResult {
  items: CleanupItem[];
  totalMB: number;
  inUseMB: number;
  optionalMB: number;
  runningBrowsers: string[];
  status: 'optimal' | 'moderate' | 'action_needed';
  statusLabel: string;
  statusMessage: string;
  scannedAt: string;
}

export interface HardCleanupOptions {
  closeBrowsers: boolean;
  includeGradle: boolean;
  includeWindowsUpdate: boolean;
}

export interface HardCleanupResult {
  results: { id: string; name: string; freedMB: number; remainingMB: number }[];
  totalFreedMB: number;
  closedBrowsers: string[];
  ramFreedMB: number;
  dnsFlushed: boolean;
  wuOutput: string;
  timestamp: string;
}

export interface CleanupRunResult {
  results: { id: string; name: string; freedMB: number; remainingMB: number }[];
  totalFreedMB: number;
  timestamp: string;
}

export interface ProcessItem {
  pid: number;
  name: string;
  ramMB: number;
  cpuSec: number;
  title: string;
  reason?: string;
  whitelisted?: boolean;
  isTarget?: boolean;
}

export interface TaskScanResult {
  unnecessary: ProcessItem[];
  userRunning: ProcessItem[];
  defaultTargets: string[];
  protectedCount: number;
}

export interface StartupItem {
  name: string;
  command: string;
  scope: 'HKCU' | 'HKLM';
  enabled: boolean;
  requiresAdmin: boolean;
}

export interface LargeJunkFile {
  path: string;
  name: string;
  drive: string;
  ext: string;
  category: 'Installer' | 'Log/Temp';
  sizeMB: number;
  modified: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  category: 'Cleanup' | 'Parameter' | 'Task Killer' | 'RAM Boost' | 'Startup' | 'Large Files' | 'Admin' | 'Uninstaller';
  title: string;
  details: string;
  freedMB?: number;
}

export interface UpdateAsset {
  name: string;
  url: string;
  sizeMB: number;
  kind: 'portable' | 'msi';
}

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  tagName: string;
  releaseName: string;
  releaseUrl: string;
  publishedAt: string;
  notes: string;
  updateAvailable: boolean;
  installMode: 'portable' | 'msi';
  preferredAsset: UpdateAsset | null;
  portableAsset: UpdateAsset | null;
  msiAsset: UpdateAsset | null;
  checksumUrl: string | null;
  checkedAt: string;
}

export interface UpdateProgress {
  stage: 'downloading' | 'verifying' | 'launching';
  percent: number;
  downloadedMB: number;
  totalMB: number;
}

export interface InstalledApp {
  id: string;
  name: string;
  version: string;
  publisher: string;
  installDate: string;
  installLocation: string;
  sizeMB: number;
  uninstallString: string;
  quietUninstallString: string;
  scope: string;
  registryKey: string;
  isProtected: boolean;
}

export interface LeftoverFileItem {
  id: string;
  path: string;
  category: string;
  sizeMB: number;
  fileCount: number;
  selectedByDefault: boolean;
}

export interface LeftoverRegistryItem {
  id: string;
  path: string;
  valueName: string;
  category: string;
  kind: 'key' | 'value';
  selectedByDefault: boolean;
}

export interface AppLeftoverScan {
  appName: string;
  files: LeftoverFileItem[];
  registry: LeftoverRegistryItem[];
  totalSizeMB: number;
  scannedAt: string;
}

export interface AppPurgeResult {
  filesRemovedCount: number;
  freedMB: number;
  registryRemovedCount: number;
  restorePointCreated: boolean;
  failed: { item: string; reason: string }[];
  timestamp: string;
}

export interface LiveTelemetry {
  cpuLoad: number;
  cpuTempC: number | null;
  cpuTempSource?: string;
  cpuTempNeedsAdmin?: boolean;
  gpuName: string;
  gpuLoad: number;
  gpuTempC: number | null;
  isIntegratedGpu: boolean;
  tempSource: string;
  netDownKB: number;
  netUpKB: number;
  adapterName: string;
}

export interface FolderSpaceItem {
  name: string;
  path: string;
  isDir: boolean;
  sizeMB: number;
  files: number;
  truncated: boolean;
}

export interface FolderSpaceResult {
  currentPath: string;
  parentPath: string | null;
  totalMB: number;
  items: FolderSpaceItem[];
}

export interface DuplicateGroup {
  hash: string;
  sizeMB: number;
  files: { path: string; name: string; modified: string; isOriginal: boolean }[];
}

export interface EmptyShortcutScan {
  emptyFolders: { path: string; drive: string }[];
  brokenShortcuts: { path: string; name: string; missingTarget: string }[];
}

export interface CuratedService {
  name: string;
  label: string;
  displayName: string;
  desc: string;
  safeMode: 'Disabled' | 'Manual';
  state: string;
  startMode: string;
}

export interface AppxAppItem {
  name: string;
  packageFullName: string;
  publisher: string;
  version: string;
}

export interface PrivacySettings {
  adIdDisabled: boolean;
  tailoredDisabled: boolean;
  bingSearchDisabled: boolean;
  feedbackDisabled: boolean;
  activityHistoryDisabled: boolean;
  telemetryMinimized: boolean;
}

export interface ContextMenuHandlerItem {
  id: string;
  name: string;
  scope: string;
  clsid: string;
  enabled: boolean;
}

export interface NetworkAdapterItem {
  name: string;
  description: string;
  ifIndex: number;
  linkSpeed: string;
  ip: string;
  dns: string[];
}

export interface PingResult {
  ok: boolean;
  host: string;
  avgMs?: number;
  minMs?: number;
  maxMs?: number;
  samples?: number[];
  message?: string;
}

export interface HardwareDetails {
  motherboard: string;
  biosVersion: string;
  cpu: { name: string; cores: number; threads: number; maxClockMHz: number; socket: string };
  gpus: { name: string; driverVersion: string; vramGB: number; resolution: string }[];
  ramSticks: { slot: string; manufacturer: string; capacityGB: number; speedMHz: number; partNumber: string }[];
  disks: {
    model: string;
    mediaType: string;
    busType: string;
    sizeGB: number;
    health: string;
    temperatureC: number | null;
    wearPercent: number | null;
    powerOnHours: number | null;
    readErrors: number;
  }[];
  battery: { present: boolean; chargePercent: number; status: string; name: string };
}

export interface PulseApi {
  getOverview: () => Promise<SystemOverview>;
  getLiveTelemetry: () => Promise<LiveTelemetry>;
  scanCleanup: () => Promise<CleanupScanResult>;
  runCleanup: (ids: string[]) => Promise<CleanupRunResult>;
  runHardCleanup: (opts: HardCleanupOptions) => Promise<HardCleanupResult>;
  applyMenuDelay: (ms: number) => Promise<{ applied: boolean; menuShowDelay: number }>;
  toggleClassicMenu: (enable: boolean) => Promise<{ classicContextMenu: boolean }>;
  applyTimeouts: (optimize: boolean) => Promise<{ optimized: boolean; hungAppTimeout: number; waitToKillAppTimeout: number }>;
  toggleTipsAds: (disable: boolean) => Promise<{ tipsDisabled: boolean }>;
  setPowerPlan: (guid: string) => Promise<{ activeGuid: string }>;
  resetAllTweaks: () => Promise<{ reset: boolean }>;
  cleanRam: () => Promise<{ freeBeforeMB: number; freeAfterMB: number; freedMB: number; processesTrimmed: number }>;
  scanTasks: (customTargets: string[], whitelist: string[]) => Promise<TaskScanResult>;
  killTasks: (pids: number[], whitelist: string[]) => Promise<{ killedCount: number; freedMB: number; skipped: string[] }>;
  listStartup: () => Promise<{ items: StartupItem[] }>;
  toggleStartup: (name: string, scope: 'HKCU' | 'HKLM', enable: boolean) => Promise<{ ok: boolean; enabled?: boolean; error?: string; requiresAdmin?: boolean }>;
  scanLargeJunk: (drives: string[], minSizeMB: number) => Promise<{ files: LargeJunkFile[]; totalMB: number }>;
  deleteSelectedFiles: (paths: string[]) => Promise<{ deletedCount: number; freedMB: number; failed: { path: string; reason: string }[] }>;
  runAdminAction: (action: string, payload?: Record<string, unknown>) => Promise<{ ok: boolean; requiresAdmin?: boolean; output: string }>;
  listInstalledApps: () => Promise<{ apps: InstalledApp[] }>;
  runStandardUninstaller: (appItem: InstalledApp) => Promise<{ ok: boolean; exitCode?: number; canceled?: boolean; skipped?: boolean; missingBinary?: boolean; message: string }>;
  scanAppLeftovers: (appItem: InstalledApp) => Promise<AppLeftoverScan>;
  purgeAppLeftovers: (payload: {
    filePaths: string[];
    registryItems: LeftoverRegistryItem[];
    createRestorePoint: boolean;
    installLocation?: string;
    appName?: string;
  }) => Promise<AppPurgeResult & { stoppedProcesses?: number }>;
  listAppxApps: () => Promise<{ apps: AppxAppItem[] }>;
  removeAppxApp: (packageFullName: string) => Promise<{ ok: boolean; message: string }>;
  analyzeFolderSpace: (targetDir: string) => Promise<FolderSpaceResult>;
  scanDuplicateFiles: (drives: string[], minSizeMB: number) => Promise<{ groups: DuplicateGroup[]; wastedMB: number; scannedFiles: number }>;
  scanEmptyAndShortcuts: (drives: string[]) => Promise<EmptyShortcutScan>;
  deleteEmptyAndShortcuts: (folders: string[], shortcuts: string[]) => Promise<{ removedFolders: number; removedShortcuts: number }>;
  listCuratedServices: () => Promise<{ services: CuratedService[] }>;
  setServiceMode: (name: string, mode: 'Disabled' | 'Manual' | 'Automatic') => Promise<{ ok: boolean; requiresAdmin?: boolean; message: string }>;
  getPrivacySettings: () => Promise<PrivacySettings>;
  setPrivacySetting: (key: string, enable: boolean) => Promise<{ ok: boolean; requiresAdmin?: boolean; message?: string }>;
  listContextMenuHandlers: () => Promise<{ items: ContextMenuHandlerItem[] }>;
  toggleContextMenuHandler: (regPath: string, enable: boolean) => Promise<{ ok: boolean; enabled?: boolean; requiresAdmin?: boolean; message?: string }>;
  getNetworkStatus: () => Promise<{ adapters: NetworkAdapterItem[] }>;
  setAdapterDns: (ifIndex: number, preset: string) => Promise<{ ok: boolean; requiresAdmin?: boolean; message: string }>;
  runPingTest: (host: string) => Promise<PingResult>;
  resetNetworkStack: () => Promise<{ ok: boolean; requiresAdmin?: boolean; output: string }>;
  getHardwareDetails: () => Promise<HardwareDetails>;
  toggleFocusBoost: (args: {
    enable: boolean;
    previousPowerPlanGuid?: string | null;
    customTargets?: string[];
    whitelist?: string[];
  }) => Promise<{ active: boolean; previousPowerPlanGuid?: string; activePowerPlan?: string; killedCount?: number; freedRamMB?: number }>;
  setMinimizeToTray: (enabled: boolean) => Promise<{ minimizeToTray: boolean }>;
  getMinimizeToTray: () => Promise<{ minimizeToTray: boolean }>;
  quitApp: () => Promise<void>;
  onTrayActionComplete: (cb: (data: { type: string; freedMB: number }) => void) => () => void;
  getTheme: () => Promise<{ shouldUseDarkColors: boolean; themeSource: ThemeMode }>;
  setTheme: (mode: ThemeMode) => Promise<{ shouldUseDarkColors: boolean; themeSource: ThemeMode }>;
  onSystemThemeUpdated: (cb: (data: { shouldUseDarkColors: boolean; themeSource: ThemeMode }) => void) => () => void;
  openExternal: (url: string) => Promise<{ ok: boolean }>;
  exportReport: (format: 'txt' | 'json', content: string) => Promise<{ canceled: boolean; filePath?: string }>;
  relaunchAdmin: () => Promise<{ ok: boolean; error?: string }>;
  getVersion: () => Promise<string>;
  checkForUpdates: () => Promise<UpdateInfo>;
  downloadAndInstallUpdate: (
    asset: UpdateAsset,
    checksumUrl: string | null
  ) => Promise<{ ok: boolean; destPath: string; sha256Verified: boolean; kind: 'portable' | 'msi' }>;
  onUpdateStatus: (cb: (info: UpdateInfo) => void) => () => void;
  onOpenUpdateDialog: (cb: (info: UpdateInfo) => void) => () => void;
  onUpdateProgress: (cb: (progress: UpdateProgress) => void) => () => void;
}

declare global {
  interface Window {
    pulseApi: PulseApi;
  }
}
