import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ThemeProvider,
  CssBaseline,
  Box,
  Stack,
  Typography,
  IconButton,
  Button,
  Chip,
  Tooltip,
  ToggleButtonGroup,
  ToggleButton,
  Snackbar,
  Alert,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  LinearProgress
} from '@mui/material';
import {
  Activity,
  Trash2,
  Sliders,
  Zap,
  Power,
  FileSearch,
  Shield,
  History,
  Info,
  Sun,
  Moon,
  Monitor,
  Lock,
  ShieldCheck,
  ArrowUpCircle,
  PackageX
} from 'lucide-react';
import { buildPulseTheme } from './theme';
import {
  CleanupScanResult,
  HardCleanupOptions,
  HistoryEntry,
  InstalledApp,
  LargeJunkFile,
  StartupItem,
  SystemOverview,
  TaskScanResult,
  ThemeMode,
  UpdateAsset,
  UpdateInfo,
  UpdateProgress
} from './types';
import { DeveloperInfoDialog, PulseTuneLogo } from './components/DeveloperInfoDialog';
import { HardCleanupDialog } from './components/HardCleanupDialog';
import { UpdateDialog } from './components/UpdateDialog';
import { DashboardTab } from './components/DashboardTab';
import { CleanupTab } from './components/CleanupTab';
import { ParametersTab } from './components/ParametersTab';
import { TaskKillerTab } from './components/TaskKillerTab';
import { StartupTab } from './components/StartupTab';
import { LargeFilesTab } from './components/LargeFilesTab';
import { AdminTab } from './components/AdminTab';
import { HistoryTab } from './components/HistoryTab';
import { UninstallerTab } from './components/UninstallerTab';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: <Activity size={19} /> },
  { id: 'cleanup', label: 'Cleanup & Browsers', icon: <Trash2 size={19} /> },
  { id: 'parameters', label: 'Parameters & Tweaks', icon: <Sliders size={19} /> },
  { id: 'tasks', label: 'Auto Task Killer', icon: <Zap size={19} /> },
  { id: 'startup', label: 'Startup Manager', icon: <Power size={19} /> },
  { id: 'uninstaller', label: 'Deep Uninstaller', icon: <PackageX size={19} /> },
  { id: 'largefiles', label: 'Large Junk Finder', icon: <FileSearch size={19} /> },
  { id: 'admin', label: 'Admin Maintenance', icon: <Shield size={19} /> },
  { id: 'history', label: 'History & Reports', icon: <History size={19} /> }
];

function loadLS<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadLS<ThemeMode>('pt_theme', 'system'));
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true
  );
  const [infoOpen, setInfoOpen] = useState(false);
  const [hardCleanOpen, setHardCleanOpen] = useState(false);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [downloadingUpdate, setDownloadingUpdate] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<UpdateProgress | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);

  const [overview, setOverview] = useState<SystemOverview | null>(null);
  const [scan, setScan] = useState<CleanupScanResult | null>(null);
  const [taskData, setTaskData] = useState<TaskScanResult | null>(null);
  const [startupItems, setStartupItems] = useState<StartupItem[]>([]);
  const [installedApps, setInstalledApps] = useState<InstalledApp[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [largeFiles, setLargeFiles] = useState<LargeJunkFile[]>([]);
  const [adminConsole, setAdminConsole] = useState<string>('');

  const [loadingOverview, setLoadingOverview] = useState(false);
  const [scanningCleanup, setScanningCleanup] = useState(false);
  const [scanningLarge, setScanningLarge] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Persistent Automation Settings
  const [autoTaskGuard, setAutoTaskGuard] = useState<boolean>(() => loadLS('pt_auto_task', false));
  const [autoTaskIntervalSec, setAutoTaskIntervalSec] = useState<number>(() => loadLS('pt_auto_task_sec', 60));
  const [autoKilledTotal, setAutoKilledTotal] = useState<number>(() => loadLS('pt_auto_killed', 0));
  const [whitelist, setWhitelist] = useState<string[]>(() => loadLS('pt_whitelist', []));
  const [customTargets, setCustomTargets] = useState<string[]>(() => loadLS('pt_custom_targets', []));

  const [autoBrowserClean, setAutoBrowserClean] = useState<boolean>(() => loadLS('pt_auto_browser', false));
  const [autoBrowserIntervalMin, setAutoBrowserIntervalMin] = useState<number>(() => loadLS('pt_auto_browser_min', 60));
  const [lastAutoBrowserClean, setLastAutoBrowserClean] = useState<string | null>(() => loadLS('pt_last_auto_browser', null));

  const [history, setHistory] = useState<HistoryEntry[]>(() => loadLS('pt_history', []));
  const [toast, setToast] = useState<{ open: boolean; message: string; severity: 'success' | 'info' | 'warning' | 'error' }>({
    open: false,
    message: '',
    severity: 'info'
  });

  const notify = useCallback((message: string, severity: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    setToast({ open: true, message, severity });
  }, []);

  const addHistory = useCallback(
    (category: HistoryEntry['category'], title: string, details: string, freedMB?: number) => {
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toISOString(),
        category,
        title,
        details,
        freedMB
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 200);
        localStorage.setItem('pt_history', JSON.stringify(next));
        return next;
      });
    },
    []
  );

  // Sync adaptive & forced theme with Electron nativeTheme + OS preference
  useEffect(() => {
    localStorage.setItem('pt_theme', JSON.stringify(themeMode));
    window.pulseApi.setTheme(themeMode).then((res) => {
      setSystemDark(res.shouldUseDarkColors);
    }).catch(() => {});
  }, [themeMode]);

  useEffect(() => {
    window.pulseApi.getTheme().then((res) => setSystemDark(res.shouldUseDarkColors)).catch(() => {});
    const unsub = window.pulseApi.onSystemThemeUpdated((data) => {
      setSystemDark(data.shouldUseDarkColors);
    });
    return unsub;
  }, []);

  // Listen to background GitHub update checks, desktop toast clicks & download progress
  useEffect(() => {
    const u1 = window.pulseApi.onUpdateStatus((info) => {
      setUpdateInfo(info);
    });
    const u2 = window.pulseApi.onOpenUpdateDialog((info) => {
      setUpdateInfo(info);
      setUpdateDialogOpen(true);
    });
    const u3 = window.pulseApi.onUpdateProgress((prog) => {
      setUpdateProgress(prog);
    });
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  const handleCheckUpdates = useCallback(async (openDialog = true) => {
    if (openDialog) setUpdateDialogOpen(true);
    setCheckingUpdate(true);
    setUpdateError(null);
    try {
      const info = await window.pulseApi.checkForUpdates();
      setUpdateInfo(info);
      if (info.updateAvailable) {
        notify(`PulseTune v${info.latestVersion} is available on GitHub!`, 'info');
      }
    } catch (err: unknown) {
      setUpdateError((err as Error).message || 'Could not reach GitHub Releases.');
    } finally {
      setCheckingUpdate(false);
    }
  }, [notify]);

  const handleInstallUpdate = async (asset: UpdateAsset) => {
    setDownloadingUpdate(true);
    setUpdateError(null);
    setUpdateProgress({ stage: 'downloading', percent: 0, downloadedMB: 0, totalMB: asset.sizeMB });
    try {
      const res = await window.pulseApi.downloadAndInstallUpdate(asset, updateInfo?.checksumUrl || null);
      if (res.ok) {
        notify('Update downloaded & verified. Launching installer...', 'success');
      }
    } catch (err: unknown) {
      setUpdateError((err as Error).message || 'Update download failed.');
      setDownloadingUpdate(false);
    }
  };

  const isDark = themeMode === 'dark' ? true : themeMode === 'light' ? false : systemDark;
  const theme = useMemo(() => buildPulseTheme(isDark), [isDark]);

  // Persist user preferences
  useEffect(() => { localStorage.setItem('pt_auto_task', JSON.stringify(autoTaskGuard)); }, [autoTaskGuard]);
  useEffect(() => { localStorage.setItem('pt_auto_task_sec', JSON.stringify(autoTaskIntervalSec)); }, [autoTaskIntervalSec]);
  useEffect(() => { localStorage.setItem('pt_auto_killed', JSON.stringify(autoKilledTotal)); }, [autoKilledTotal]);
  useEffect(() => { localStorage.setItem('pt_whitelist', JSON.stringify(whitelist)); }, [whitelist]);
  useEffect(() => { localStorage.setItem('pt_custom_targets', JSON.stringify(customTargets)); }, [customTargets]);
  useEffect(() => { localStorage.setItem('pt_auto_browser', JSON.stringify(autoBrowserClean)); }, [autoBrowserClean]);
  useEffect(() => { localStorage.setItem('pt_auto_browser_min', JSON.stringify(autoBrowserIntervalMin)); }, [autoBrowserIntervalMin]);
  useEffect(() => { localStorage.setItem('pt_last_auto_browser', JSON.stringify(lastAutoBrowserClean)); }, [lastAutoBrowserClean]);

  const refreshOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await window.pulseApi.getOverview();
      setOverview(data);
    } catch (err: unknown) {
      notify(`Telemetry error: ${(err as Error).message}`, 'error');
    } finally {
      setLoadingOverview(false);
    }
  }, [notify]);

  const runScanCleanup = useCallback(async () => {
    setScanningCleanup(true);
    try {
      const data = await window.pulseApi.scanCleanup();
      setScan(data);
    } catch (err: unknown) {
      notify(`Scan error: ${(err as Error).message}`, 'error');
    } finally {
      setScanningCleanup(false);
    }
  }, [notify]);

  const runScanTasks = useCallback(async () => {
    try {
      const res = await window.pulseApi.scanTasks(customTargets, whitelist);
      setTaskData(res);
      return res;
    } catch (err: unknown) {
      notify(`Task scan error: ${(err as Error).message}`, 'error');
      return null;
    }
  }, [customTargets, whitelist, notify]);

  const refreshStartup = useCallback(async () => {
    try {
      const res = await window.pulseApi.listStartup();
      setStartupItems(res.items || []);
    } catch (err: unknown) {
      notify(`Startup scan error: ${(err as Error).message}`, 'error');
    }
  }, [notify]);

  const refreshInstalledApps = useCallback(async () => {
    setLoadingApps(true);
    try {
      const res = await window.pulseApi.listInstalledApps();
      setInstalledApps(res.apps || []);
    } catch (err: unknown) {
      notify(`App list error: ${(err as Error).message}`, 'error');
    } finally {
      setLoadingApps(false);
    }
  }, [notify]);

  // Initial Load + Live Telemetry Polling (every 12s on dashboard)
  useEffect(() => {
    refreshOverview();
    runScanCleanup();
    runScanTasks();
    refreshStartup();
    refreshInstalledApps();
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      if (activeTab === 'dashboard' && !busyAction) {
        window.pulseApi.getOverview().then(setOverview).catch(() => {});
      }
    }, 12000);
    return () => clearInterval(id);
  }, [activeTab, busyAction]);

  // Automatic Task Killer Scheduler
  const autoTaskRef = useRef({ customTargets, whitelist });
  autoTaskRef.current = { customTargets, whitelist };

  useEffect(() => {
    if (!autoTaskGuard) return;
    const tick = async () => {
      try {
        const res = await window.pulseApi.scanTasks(autoTaskRef.current.customTargets, autoTaskRef.current.whitelist);
        setTaskData(res);
        if (res.unnecessary.length > 0) {
          const killRes = await window.pulseApi.killTasks(
            res.unnecessary.map((p) => p.pid),
            autoTaskRef.current.whitelist
          );
          if (killRes.killedCount > 0) {
            setAutoKilledTotal((c) => c + killRes.killedCount);
            addHistory(
              'Task Killer',
              `Auto-Guard Terminated ${killRes.killedCount} Task(s)`,
              `Automatically freed ${killRes.freedMB} MB RAM from unnecessary background tasks.`,
              killRes.freedMB
            );
            notify(`Auto-Guard terminated ${killRes.killedCount} unnecessary task(s) (+${killRes.freedMB} MB RAM)`, 'info');
          }
        }
      } catch {}
    };
    tick();
    const timer = setInterval(tick, autoTaskIntervalSec * 1000);
    return () => clearInterval(timer);
  }, [autoTaskGuard, autoTaskIntervalSec, addHistory, notify]);

  // Automatic Internet Browsing Data Cleaner Scheduler (C: Drive)
  useEffect(() => {
    if (!autoBrowserClean) return;
    const browserIds = ['firefox_cache', 'edge_cache', 'brave_cache', 'opera_cache', 'chrome_cache', 'wer_crash'];
    const tick = async () => {
      try {
        const res = await window.pulseApi.runCleanup(browserIds);
        setLastAutoBrowserClean(new Date().toISOString());
        if (res.totalFreedMB > 0.1) {
          addHistory(
            'Cleanup',
            'Auto Internet Browsing Data Cleanup',
            `Automatically cleaned C: drive browser caches and freed ${res.totalFreedMB} MB.`,
            res.totalFreedMB
          );
          notify(`Auto Browser Cleaner freed ${res.totalFreedMB} MB from C: drive`, 'info');
          runScanCleanup();
          refreshOverview();
        }
      } catch {}
    };
    const timer = setInterval(tick, autoBrowserIntervalMin * 60 * 1000);
    return () => clearInterval(timer);
  }, [autoBrowserClean, autoBrowserIntervalMin, addHistory, notify, runScanCleanup, refreshOverview]);

  // Handlers
  const handleCleanIds = async (ids: string[], label: string) => {
    setBusyAction(ids.length === 1 ? ids[0] : 'quick_clean');
    try {
      const res = await window.pulseApi.runCleanup(ids);
      addHistory('Cleanup', label, `Permanently cleaned ${res.results.length} target(s).`, res.totalFreedMB);
      notify(`${label}: Freed ${res.totalFreedMB} MB permanently`, 'success');
      await Promise.all([runScanCleanup(), refreshOverview()]);
    } catch (err: unknown) {
      notify(`Cleanup failed: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleQuickSafeClean = () => {
    if (!scan) return;
    const safeIds = scan.items.filter((i) => i.defaultSelected).map((i) => i.id);
    handleCleanIds(safeIds, 'Quick Safe System & Browser Cleanup');
  };

  const handleHardCleanup = async (opts: HardCleanupOptions) => {
    setBusyAction('hard_clean');
    try {
      const res = await window.pulseApi.runHardCleanup(opts);
      const extras = [
        res.closedBrowsers.length ? `Closed browsers: ${res.closedBrowsers.join(', ')}` : '',
        res.ramFreedMB > 0 ? `RAM freed: +${res.ramFreedMB} MB` : '',
        res.dnsFlushed ? 'DNS flushed' : '',
        res.wuOutput ? 'Windows Update cache cleaned' : ''
      ].filter(Boolean).join(' • ');
      addHistory(
        'Cleanup',
        'Hard Cleanup (Deep Force Clean)',
        `Permanently freed ${res.totalFreedMB} MB across ${res.results.length} targets.${extras ? ' ' + extras : ''}`,
        res.totalFreedMB
      );
      notify(
        `Hard Cleanup complete: Freed ${res.totalFreedMB} MB storage${res.ramFreedMB > 0 ? ` + ${res.ramFreedMB} MB RAM` : ''}`,
        'success'
      );
      await Promise.all([runScanCleanup(), refreshOverview(), runScanTasks()]);
    } catch (err: unknown) {
      notify(`Hard Cleanup failed: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCleanRam = async () => {
    setBusyAction('ram');
    try {
      const res = await window.pulseApi.cleanRam();
      addHistory(
        'RAM Boost',
        'Working Set Memory Clean',
        `Trimmed ${res.processesTrimmed} processes. Free RAM: ${res.freeBeforeMB} MB → ${res.freeAfterMB} MB.`,
        res.freedMB
      );
      notify(`RAM Boosted: +${res.freedMB} MB freed (${res.processesTrimmed} processes trimmed)`, 'success');
      await refreshOverview();
    } catch (err: unknown) {
      notify(`RAM clean error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleApplyMenuDelay = async (ms: number) => {
    setBusyAction('menuDelay');
    try {
      await window.pulseApi.applyMenuDelay(ms);
      addHistory('Parameter', `MenuShowDelay set to ${ms} ms`, 'Applied live via Win32 SPI_SETMENUSHOWDELAY (smooth animations preserved).');
      notify(`MenuShowDelay set to ${ms} ms live!`, 'success');
      await refreshOverview();
    } catch (err: unknown) {
      notify(`Error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleClassicMenu = async (enable: boolean) => {
    setBusyAction('classicMenu');
    try {
      await window.pulseApi.toggleClassicMenu(enable);
      addHistory('Parameter', enable ? 'Classic Right-Click Menu Enabled' : 'Windows 11 Modern Context Menu Restored', 'Windows Explorer restarted cleanly.');
      notify(enable ? 'Classic instant right-click menu enabled!' : 'Windows 11 modern context menu restored.', 'success');
      await refreshOverview();
    } catch (err: unknown) {
      notify(`Error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleApplyTimeouts = async (optimize: boolean) => {
    setBusyAction('timeouts');
    try {
      await window.pulseApi.applyTimeouts(optimize);
      addHistory('Parameter', optimize ? 'App Timeouts Optimized' : 'App Timeouts Restored', optimize ? 'Hung=2000ms, WaitToKill=3000ms, Hooks=2000ms' : 'Restored Windows default timeouts.');
      notify(optimize ? 'App hang & shutdown timeouts optimized!' : 'Timeouts restored to Windows defaults.', 'success');
      await refreshOverview();
    } catch (err: unknown) {
      notify(`Error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleTipsAds = async (disable: boolean) => {
    setBusyAction('tipsAds');
    try {
      await window.pulseApi.toggleTipsAds(disable);
      addHistory('Parameter', disable ? 'Windows Tips & Explorer Ads Disabled' : 'Windows Tips Restored', 'Updated ContentDeliveryManager & Explorer notifications.');
      notify(disable ? 'Windows tips & Explorer ads disabled!' : 'Windows tips & suggestions restored.', 'success');
      await refreshOverview();
    } catch (err: unknown) {
      notify(`Error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSetPowerPlan = async (guid: string) => {
    setBusyAction('powerPlan');
    try {
      await window.pulseApi.setPowerPlan(guid);
      const planName = overview?.powerPlan.plans.find((p) => p.guid === guid)?.name || guid;
      addHistory('Parameter', `Power Plan Switched: ${planName}`, `Active GUID: ${guid}`);
      notify(`Power plan switched to ${planName}`, 'success');
      await refreshOverview();
    } catch (err: unknown) {
      notify(`Error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetAllTweaks = async () => {
    setBusyAction('resetAll');
    try {
      await window.pulseApi.resetAllTweaks();
      addHistory('Parameter', 'All Tweaks Reset to Defaults', 'Restored MenuShowDelay=400ms, Modern Context Menu, Default Timeouts & Tips.');
      notify('All UI/responsiveness tweaks restored to Windows defaults.', 'info');
      await refreshOverview();
    } catch (err: unknown) {
      notify(`Reset error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleKillPids = async (pids: number[], label: string) => {
    setBusyAction('killTasks');
    try {
      const res = await window.pulseApi.killTasks(pids, whitelist);
      addHistory('Task Killer', label, `Killed ${res.killedCount} process(es).${res.skipped.length ? ' Skipped: ' + res.skipped.join(', ') : ''}`, res.freedMB);
      notify(
        res.killedCount > 0
          ? `Terminated ${res.killedCount} task(s) (+${res.freedMB} MB RAM freed)`
          : res.skipped[0] || 'No tasks terminated',
        res.killedCount > 0 ? 'success' : 'warning'
      );
      await Promise.all([runScanTasks(), refreshOverview()]);
    } catch (err: unknown) {
      notify(`Error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleStartup = async (item: StartupItem, enable: boolean) => {
    setBusyAction('startup');
    try {
      const res = await window.pulseApi.toggleStartup(item.name, item.scope, enable);
      if (res.ok) {
        addHistory('Startup', `${item.name} ${enable ? 'Enabled' : 'Disabled'}`, `Scope: ${item.scope}`);
        notify(`${item.name} ${enable ? 'enabled' : 'disabled'} at startup`, 'success');
        await refreshStartup();
      } else {
        notify(res.error || 'Administrator privileges required for HKLM items', 'warning');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleScanLarge = async (drives: string[], minSizeMB: number) => {
    setScanningLarge(true);
    try {
      const res = await window.pulseApi.scanLargeJunk(drives, minSizeMB);
      setLargeFiles(res.files);
      notify(`Found ${res.files.length} large candidate file(s) (${res.totalMB} MB)`, 'info');
    } catch (err: unknown) {
      notify(`Scan error: ${(err as Error).message}`, 'error');
    } finally {
      setScanningLarge(false);
    }
  };

  const handleDeleteLarge = async (paths: string[]) => {
    setBusyAction('deleteLarge');
    try {
      const res = await window.pulseApi.deleteSelectedFiles(paths);
      addHistory('Large Files', `Deleted ${res.deletedCount} Large File(s)`, `Permanently removed selected files.`, res.freedMB);
      notify(`Deleted ${res.deletedCount} file(s), freed ${res.freedMB} MB`, 'success');
      setLargeFiles((prev) => prev.filter((f) => !paths.includes(f.path)));
      await refreshOverview();
    } catch (err: unknown) {
      notify(`Delete error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRunAdminAction = async (action: string, label: string, payload?: Record<string, unknown>) => {
    setBusyAction(action);
    setAdminConsole(`> Executing ${label}...\n`);
    try {
      const res = await window.pulseApi.runAdminAction(action, payload);
      setAdminConsole((prev) => prev + '\n' + res.output);
      if (res.requiresAdmin) {
        notify('Administrator privileges required — click "Restart as Admin" in the top bar.', 'warning');
      } else {
        addHistory('Admin', label, res.output.slice(0, 180));
        notify(`${label} completed!`, res.ok ? 'success' : 'warning');
        await refreshOverview();
      }
    } catch (err: unknown) {
      setAdminConsole((prev) => prev + `\nERROR: ${(err as Error).message}`);
      notify(`Admin action error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRelaunchAdmin = async () => {
    const res = await window.pulseApi.relaunchAdmin();
    if (!res.ok) {
      notify(res.error || 'Elevation canceled by user.', 'warning');
    }
  };

  const handleExportReport = async (format: 'txt' | 'json') => {
    const content =
      format === 'json'
        ? JSON.stringify(
            {
              application: 'PulseTune v1.4.0',
              developer: 'Tanym Barakah — NIHAR TECHNOLOGIES',
              exportedAt: new Date().toISOString(),
              system: overview,
              history
            },
            null,
            2
          )
        : [
            '====================================================',
            'PulseTune v1.4.0 — System Optimization Report',
            'Developer: Tanym Barakah | NIHAR TECHNOLOGIES',
            `Exported: ${new Date().toLocaleString()}`,
            '====================================================',
            '',
            ...history.map(
              (h) =>
                `[${new Date(h.timestamp).toLocaleString()}] (${h.category}) ${h.title}${
                  h.freedMB ? ` [+${h.freedMB} MB]` : ''
                }\n  ${h.details}`
            )
          ].join('\n');

    const res = await window.pulseApi.exportReport(format, content);
    if (!res.canceled && res.filePath) {
      notify(`Report saved to ${res.filePath}`, 'success');
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', bgcolor: 'background.default' }}>
        {/* Left Material Navigation Sidebar */}
        <Box
          sx={(t) => ({
            width: 248,
            flexShrink: 0,
            borderRight: `1px solid ${t.palette.divider}`,
            bgcolor: 'background.paper',
            display: 'flex',
            flexDirection: 'column',
            p: 2
          })}
        >
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ px: 0.75, pb: 2 }}>
            <PulseTuneLogo size={38} />
            <Box>
              <Typography variant="h6" lineHeight={1.1} fontWeight={800}>
                PulseTune
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5, letterSpacing: 0.5 }}>
                NIHAR TECHNOLOGIES
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ mb: 1.5 }} />

          <List sx={{ flexGrow: 1, p: 0 }}>
            {NAV_ITEMS.map((item) => {
              const selected = activeTab === item.id;
              return (
                <ListItemButton
                  key={item.id}
                  selected={selected}
                  onClick={() => setActiveTab(item.id)}
                  sx={{
                    borderRadius: 3,
                    mb: 0.5,
                    py: 1,
                    '&.Mui-selected': {
                      bgcolor: isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(2, 132, 199, 0.11)',
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': { color: 'primary.main' }
                    }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 34, color: 'text.secondary' }}>{item.icon}</ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: 13.5, fontWeight: selected ? 700 : 500 }}
                  />
                </ListItemButton>
              );
            })}
          </List>

          <Divider sx={{ my: 1.5 }} />

          <Box sx={{ px: 0.75 }}>
            <Chip
              size="small"
              icon={overview?.isAdmin ? <ShieldCheck size={14} /> : <Lock size={14} />}
              color={overview?.isAdmin ? 'success' : 'default'}
              variant="outlined"
              label={overview?.isAdmin ? 'Administrator Mode' : 'Standard User Mode'}
              sx={{ width: '100%', justifyContent: 'flex-start', mb: 1 }}
            />
            {!overview?.isAdmin && (
              <Button
                fullWidth
                size="small"
                variant="outlined"
                startIcon={<Lock size={14} />}
                onClick={handleRelaunchAdmin}
              >
                Restart as Admin
              </Button>
            )}
          </Box>
        </Box>

        {/* Main Content Area */}
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100%' }}>
          {/* Top App Bar */}
          <Box
            sx={(t) => ({
              height: 64,
              px: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `1px solid ${t.palette.divider}`,
              bgcolor: 'background.paper',
              flexShrink: 0
            })}
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1.25} alignItems="center">
              {/* Direct GitHub Update Button / Badge */}
              {updateInfo?.updateAvailable ? (
                <Button
                  size="small"
                  variant="contained"
                  color="primary"
                  startIcon={<ArrowUpCircle size={16} />}
                  onClick={() => setUpdateDialogOpen(true)}
                >
                  Update v{updateInfo.latestVersion}
                </Button>
              ) : (
                <Tooltip title="Check for PulseTune Updates on GitHub">
                  <IconButton
                    onClick={() => handleCheckUpdates(true)}
                    sx={(t) => ({
                      border: `1px solid ${t.palette.divider}`,
                      borderRadius: 2.5
                    })}
                    aria-label="Check for Updates"
                  >
                    <ArrowUpCircle size={18} />
                  </IconButton>
                </Tooltip>
              )}

              {/* Adaptive System / Force Light / Force Dark Switcher */}
              <ToggleButtonGroup
                size="small"
                exclusive
                value={themeMode}
                onChange={(_e, val) => {
                  if (val) setThemeMode(val as ThemeMode);
                }}
                aria-label="Theme Mode"
              >
                <ToggleButton value="system" sx={{ px: 1.25, gap: 0.5, borderRadius: '10px 0 0 10px' }}>
                  <Monitor size={15} />
                  <Typography variant="caption" fontWeight={600}>Auto</Typography>
                </ToggleButton>
                <ToggleButton value="light" sx={{ px: 1.25, gap: 0.5 }}>
                  <Sun size={15} />
                  <Typography variant="caption" fontWeight={600}>Light</Typography>
                </ToggleButton>
                <ToggleButton value="dark" sx={{ px: 1.25, gap: 0.5, borderRadius: '0 10px 10px 0' }}>
                  <Moon size={15} />
                  <Typography variant="caption" fontWeight={600}>Dark</Typography>
                </ToggleButton>
              </ToggleButtonGroup>

              {/* Developer Information (i) Button */}
              <Tooltip title="Developer Information & GPL-3.0 License">
                <IconButton
                  color="primary"
                  onClick={() => setInfoOpen(true)}
                  sx={(t) => ({
                    border: `1px solid ${t.palette.divider}`,
                    borderRadius: 2.5
                  })}
                  aria-label="Developer Information"
                >
                  <Info size={19} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>

          {/* Global Activity Progress Bar */}
          {(busyAction || loadingOverview || scanningCleanup || scanningLarge || loadingApps) && (
            <LinearProgress sx={{ height: 3, borderRadius: 0 }} />
          )}

          {/* Scrollable View Body */}
          <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 3 }}>
            {activeTab === 'dashboard' && (
              <DashboardTab
                overview={overview}
                scan={scan}
                loadingOverview={loadingOverview}
                scanning={scanningCleanup}
                busyAction={busyAction}
                autoBrowserClean={autoBrowserClean}
                autoTaskGuard={autoTaskGuard}
                onRefresh={refreshOverview}
                onQuickScan={runScanCleanup}
                onQuickSafeClean={handleQuickSafeClean}
                onOpenHardCleanup={() => setHardCleanOpen(true)}
                onCleanRam={handleCleanRam}
                onOptimizeDrive={(letter, mediaType) => {
                  setActiveTab('admin');
                  handleRunAdminAction('optimize_drive', `Optimize ${letter}: (${mediaType})`, {
                    drive: letter,
                    mediaType
                  });
                }}
                onGoToTab={setActiveTab}
              />
            )}

            {activeTab === 'cleanup' && (
              <CleanupTab
                scan={scan}
                scanning={scanningCleanup}
                busyAction={busyAction}
                autoBrowserClean={autoBrowserClean}
                autoBrowserIntervalMin={autoBrowserIntervalMin}
                lastAutoBrowserClean={lastAutoBrowserClean}
                onToggleAutoBrowserClean={(en) => {
                  setAutoBrowserClean(en);
                  notify(
                    en
                      ? `Auto Internet Browsing Data Cleaner enabled (every ${autoBrowserIntervalMin}m)`
                      : 'Auto Browser Cleaner switched to Manual mode',
                    'info'
                  );
                }}
                onChangeAutoBrowserInterval={setAutoBrowserIntervalMin}
                onScan={runScanCleanup}
                onCleanIds={handleCleanIds}
                onOpenHardCleanup={() => setHardCleanOpen(true)}
              />
            )}

            {activeTab === 'parameters' && (
              <ParametersTab
                overview={overview}
                busyAction={busyAction}
                onApplyMenuDelay={handleApplyMenuDelay}
                onToggleClassicMenu={handleToggleClassicMenu}
                onApplyTimeouts={handleApplyTimeouts}
                onToggleTipsAds={handleToggleTipsAds}
                onSetPowerPlan={handleSetPowerPlan}
                onRefreshOverview={refreshOverview}
                onResetAll={handleResetAllTweaks}
                onCreateRestorePoint={() => {
                  setActiveTab('admin');
                  handleRunAdminAction('restore_point', 'Create System Restore Point');
                }}
              />
            )}

            {activeTab === 'tasks' && (
              <TaskKillerTab
                taskData={taskData}
                isAdmin={Boolean(overview?.isAdmin)}
                busyAction={busyAction}
                autoGuard={autoTaskGuard}
                autoGuardIntervalSec={autoTaskIntervalSec}
                autoKilledTotal={autoKilledTotal}
                whitelist={whitelist}
                customTargets={customTargets}
                onToggleAutoGuard={(en) => {
                  setAutoTaskGuard(en);
                  notify(en ? `Auto Task Killer enabled (every ${autoTaskIntervalSec}s)` : 'Auto Task Killer paused', 'info');
                }}
                onChangeInterval={setAutoTaskIntervalSec}
                onScan={runScanTasks}
                onKillPids={handleKillPids}
                onAddWhitelist={(name) => {
                  const clean = name.toLowerCase().replace(/\.exe$/i, '');
                  if (!whitelist.includes(clean)) setWhitelist([...whitelist, clean]);
                  setCustomTargets((prev) => prev.filter((x) => x !== clean));
                }}
                onRemoveWhitelist={(name) => setWhitelist((prev) => prev.filter((x) => x !== name))}
                onAddCustomTarget={(name) => {
                  const clean = name.toLowerCase().replace(/\.exe$/i, '');
                  if (!customTargets.includes(clean)) setCustomTargets([...customTargets, clean]);
                  setWhitelist((prev) => prev.filter((x) => x !== clean));
                }}
                onRemoveCustomTarget={(name) => setCustomTargets((prev) => prev.filter((x) => x !== name))}
                onRelaunchAdmin={handleRelaunchAdmin}
              />
            )}

            {activeTab === 'startup' && (
              <StartupTab
                items={startupItems}
                isAdmin={Boolean(overview?.isAdmin)}
                busyAction={busyAction}
                onRefresh={refreshStartup}
                onToggle={handleToggleStartup}
                onRelaunchAdmin={handleRelaunchAdmin}
              />
            )}

            {activeTab === 'uninstaller' && (
              <UninstallerTab
                apps={installedApps}
                loading={loadingApps}
                isAdmin={Boolean(overview?.isAdmin)}
                onRefresh={refreshInstalledApps}
                onRelaunchAdmin={handleRelaunchAdmin}
                onLogHistory={(title, details, freedMB) => addHistory('Uninstaller', title, details, freedMB)}
                onNotify={notify}
              />
            )}

            {activeTab === 'largefiles' && (
              <LargeFilesTab
                drives={overview?.drives || []}
                files={largeFiles}
                scanning={scanningLarge}
                busyAction={busyAction}
                onScan={handleScanLarge}
                onDeletePaths={handleDeleteLarge}
              />
            )}

            {activeTab === 'admin' && (
              <AdminTab
                isAdmin={Boolean(overview?.isAdmin)}
                drives={overview?.drives || []}
                busyAction={busyAction}
                consoleLog={adminConsole}
                onRelaunchAdmin={handleRelaunchAdmin}
                onRunAdminAction={handleRunAdminAction}
              />
            )}

            {activeTab === 'history' && (
              <HistoryTab
                entries={history}
                onExport={handleExportReport}
                onClear={() => {
                  setHistory([]);
                  localStorage.removeItem('pt_history');
                  notify('Optimization history cleared', 'info');
                }}
              />
            )}
          </Box>
        </Box>
      </Box>

      <DeveloperInfoDialog open={infoOpen} onClose={() => setInfoOpen(false)} />

      <UpdateDialog
        open={updateDialogOpen}
        updateInfo={updateInfo}
        checking={checkingUpdate}
        downloading={downloadingUpdate}
        progress={updateProgress}
        error={updateError}
        onClose={() => setUpdateDialogOpen(false)}
        onCheckNow={() => handleCheckUpdates(false)}
        onInstallAsset={handleInstallUpdate}
      />

      <HardCleanupDialog
        open={hardCleanOpen}
        isAdmin={Boolean(overview?.isAdmin)}
        runningBrowsers={scan?.runningBrowsers || []}
        inUseMB={scan?.inUseMB || 0}
        optionalMB={scan?.optionalMB || 0}
        onClose={() => setHardCleanOpen(false)}
        onConfirm={handleHardCleanup}
      />

      <Snackbar
        open={toast.open}
        autoHideDuration={4200}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={toast.severity}
          variant="filled"
          onClose={() => setToast((t) => ({ ...t, open: false }))}
          sx={{ borderRadius: 2.5 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </ThemeProvider>
  );
}
