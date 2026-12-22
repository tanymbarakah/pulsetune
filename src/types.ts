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

export interface PulseApi {
  getOverview: () => Promise<SystemOverview>;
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
  }) => Promise<AppPurgeResult>;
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
