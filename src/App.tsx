import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ThemeProvider,
  CssBaseline,
  Box,
  Stack,
  Typography,
  IconButton,
  Button,
  Tooltip,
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
  Shield,
  History,
  Info,
  User,
  ShieldCheck,
  ArrowUp,
  PackageX,
  Wifi,
  Server
} from 'lucide-react';
import { buildPulseTheme } from './theme';
import {
  CleanupScanResult,
  HardCleanupOptions,
  HistoryEntry,
  InstalledApp,
  LargeJunkFile,
  LiveTelemetry,
  StartupItem,
  SystemOverview,
  TaskScanResult,
  ThemeMode,
  UpdateAsset,
  UpdateInfo,
  UpdateProgress
} from './types';
import { DeveloperInfoDialog } from './components/DeveloperInfoDialog';
import { HardCleanupDialog } from './components/HardCleanupDialog';
import { UpdateDialog } from './components/UpdateDialog';
import { AnimatedThemeToggle } from './components/AnimatedThemeToggle';
import { DashboardTab } from './components/DashboardTab';
import { CleanupTab } from './components/CleanupTab';
import { ParametersTab } from './components/ParametersTab';
import { TaskKillerTab } from './components/TaskKillerTab';
import { StartupTab } from './components/StartupTab';
import { UninstallerTab } from './components/UninstallerTab';
import { NetworkTab } from './components/NetworkTab';
import { HardwareTab } from './components/HardwareTab';
import { AdminTab } from './components/AdminTab';
import { HistoryTab } from './components/HistoryTab';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: <Activity size={18} /> },
  { id: 'cleanup', label: 'Cleanup & Storage', icon: <Trash2 size={18} /> },
  { id: 'parameters', label: 'Parameters & Privacy', icon: <Sliders size={18} /> },
  { id: 'tasks', label: 'Tasks & Services', icon: <Zap size={18} /> },
  { id: 'startup', label: 'Startup Manager', icon: <Power size={18} /> },
  { id: 'uninstaller', label: 'Deep Uninstaller', icon: <PackageX size={18} /> },
  { id: 'network', label: 'Network Toolkit', icon: <Wifi size={18} /> },
  { id: 'hardware', label: 'Hardware & Health', icon: <Server size={18} /> },
  { id: 'admin', label: 'Admin & Tray', icon: <Shield size={18} /> },
  { id: 'history', label: 'History & Reports', icon: <History size={18} /> }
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
  const [telemetry, setTelemetry] = useState<LiveTelemetry | null>(null);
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

  // Focus Boost & Tray State
  const [focusBoostActive, setFocusBoostActive] = useState(false);
  const [prevPowerPlanGuid, setPrevPowerPlanGuid] = useState<string | null>(null);
  const [minimizeToTray, setMinimizeToTray] = useState<boolean>(() => loadLS('pt_min_tray', true));

  // Persistent Automation Settings
  const [autoTaskGuard, setAutoTaskGuard] = useState<boolean>(() => loadLS('pt_auto_task', false));
  const [autoTaskIntervalSec, setAutoTaskIntervalSec] = useState<number>(() => loadLS('pt_auto_task_sec', 60));
  const [autoKilledTotal, setAutoKilledTotal] = useState<number>(() => loadLS('pt_auto_killed', 0));
  const [whitelist, setWhitelist] = useState<string[]>(() => loadLS('pt_whitelist', []));
  const [customTargets, setCustomTargets] = useState<string[]>(() => loadLS('pt_custom_targets', []));

  const [autoBrowserClean, setAutoBrowserClean] = useState<boolean>(() => loadLS('pt_auto_browser', false));
  const [autoBrowserIntervalMin, setAutoBrowserIntervalMin] = useState<number>(() => loadLS('pt_auto_browser_min', 60));
  const [lastAutoBrowserClean, setLastAutoBrowserClean] = useState<string | null>(() => loadLS('pt_last_auto_browser', null));

  const [scheduledMaint, setScheduledMaint] = useState<'off' | 'daily' | 'weekly'>(() => loadLS('pt_sched_maint', 'off'));
  const [lastScheduledMaint, setLastScheduledMaint] = useState<string | null>(() => loadLS('pt_last_sched_maint', null));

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

  // Sync adaptive & forced theme with Electron nativeTheme
  useEffect(() => {
    localStorage.setItem('pt_theme', JSON.stringify(themeMode));
    window.pulseApi.setTheme(themeMode).then((res) => setSystemDark(res.shouldUseDarkColors)).catch(() => {});
  }, [themeMode]);

  useEffect(() => {
    window.pulseApi.getTheme().then((res) => setSystemDark(res.shouldUseDarkColors)).catch(() => {});
    const unsub = window.pulseApi.onSystemThemeUpdated((data) => setSystemDark(data.shouldUseDarkColors));
    return unsub;
  }, []);

  // Sync System Tray minimize preference
  useEffect(() => {
    localStorage.setItem('pt_min_tray', JSON.stringify(minimizeToTray));
    window.pulseApi.setMinimizeToTray(minimizeToTray).catch(() => {});
  }, [minimizeToTray]);

  // Listen to background GitHub update checks, desktop toast clicks, download progress & tray actions
  useEffect(() => {
    const u1 = window.pulseApi.onUpdateStatus((info) => setUpdateInfo(info));
    const u2 = window.pulseApi.onOpenUpdateDialog((info) => {
      setUpdateInfo(info);
      setUpdateDialogOpen(true);
    });
    const u3 = window.pulseApi.onUpdateProgress((prog) => setUpdateProgress(prog));
    const u4 = window.pulseApi.onTrayActionComplete((ev) => {
      addHistory(
        ev.type === 'ram' ? 'RAM Boost' : 'Cleanup',
        ev.type === 'ram' ? 'Tray RAM Boost' : 'Tray Quick Cleanup',
        `Triggered from Windows System Tray.`,
        ev.freedMB
      );
    });
    return () => { u1(); u2(); u3(); u4(); };
  }, [addHistory]);

  const isDark = themeMode === 'dark' ? true : themeMode === 'light' ? false : systemDark;
  const theme = useMemo(() => buildPulseTheme(isDark), [isDark]);

  // Persist user automation preferences
  useEffect(() => { localStorage.setItem('pt_auto_task', JSON.stringify(autoTaskGuard)); }, [autoTaskGuard]);
  useEffect(() => { localStorage.setItem('pt_auto_task_sec', JSON.stringify(autoTaskIntervalSec)); }, [autoTaskIntervalSec]);
  useEffect(() => { localStorage.setItem('pt_auto_killed', JSON.stringify(autoKilledTotal)); }, [autoKilledTotal]);
  useEffect(() => { localStorage.setItem('pt_whitelist', JSON.stringify(whitelist)); }, [whitelist]);
  useEffect(() => { localStorage.setItem('pt_custom_targets', JSON.stringify(customTargets)); }, [customTargets]);
  useEffect(() => { localStorage.setItem('pt_auto_browser', JSON.stringify(autoBrowserClean)); }, [autoBrowserClean]);
  useEffect(() => { localStorage.setItem('pt_auto_browser_min', JSON.stringify(autoBrowserIntervalMin)); }, [autoBrowserIntervalMin]);
  useEffect(() => { localStorage.setItem('pt_last_auto_browser', JSON.stringify(lastAutoBrowserClean)); }, [lastAutoBrowserClean]);
  useEffect(() => { localStorage.setItem('pt_sched_maint', JSON.stringify(scheduledMaint)); }, [scheduledMaint]);
  useEffect(() => { localStorage.setItem('pt_last_sched_maint', JSON.stringify(lastScheduledMaint)); }, [lastScheduledMaint]);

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

  const refreshLiveTelemetry = useCallback(async () => {
    try {
      const t = await window.pulseApi.getLiveTelemetry();
      setTelemetry(t);
    } catch {}
  }, []);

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

  // Initial Load
  useEffect(() => {
    refreshOverview();
    refreshLiveTelemetry();
    runScanCleanup();
    runScanTasks();
    refreshStartup();
    refreshInstalledApps();
  }, []);

  // Scheduled Auto-Maintenance check on launch
  useEffect(() => {
    if (scheduledMaint === 'off') return;
    const intervalMs = scheduledMaint === 'daily' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    const lastTs = lastScheduledMaint ? new Date(lastScheduledMaint).getTime() : 0;
    if (Date.now() - lastTs >= intervalMs) {
      const timer = setTimeout(async () => {
        try {
          const s = await window.pulseApi.scanCleanup();
          const ids = s.items.filter((i) => i.defaultSelected).map((i) => i.id);
          const res = await window.pulseApi.runCleanup(ids);
          setLastScheduledMaint(new Date().toISOString());
          if (res.totalFreedMB > 0.1) {
            addHistory('Cleanup', `Scheduled ${scheduledMaint} Maintenance`, `Automatically freed ${res.totalFreedMB} MB.`, res.totalFreedMB);
            notify(`Scheduled maintenance freed ${res.totalFreedMB} MB`, 'info');
            runScanCleanup();
            refreshOverview();
          }
        } catch {}
      }, 9000);
      return () => clearTimeout(timer);
    }
  }, [scheduledMaint, lastScheduledMaint, addHistory, notify, runScanCleanup, refreshOverview]);

  // Fast 5s Live CPU/GPU/Network polling on Dashboard & Network tabs
  useEffect(() => {
    const id = setInterval(() => {
      if ((activeTab === 'dashboard' || activeTab === 'network') && !busyAction) {
        refreshLiveTelemetry();
      }
    }, 5000);
    return () => clearInterval(id);
  }, [activeTab, busyAction, refreshLiveTelemetry]);

  // Slower 15s Full Overview polling on Dashboard
  useEffect(() => {
    const id = setInterval(() => {
      if (activeTab === 'dashboard' && !busyAction) {
        window.pulseApi.getOverview().then(setOverview).catch(() => {});
      }
    }, 15000);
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
            notify(`Auto-Guard terminated ${killRes.killedCount} task(s) (+${killRes.freedMB} MB RAM)`, 'info');
          }
        }
      } catch {}
    };
    tick();
    const timer = setInterval(tick, autoTaskIntervalSec * 1000);
    return () => clearInterval(timer);
  }, [autoTaskGuard, autoTaskIntervalSec, addHistory, notify]);

  // Automatic Internet Browsing Data Cleaner Scheduler
  useEffect(() => {
    if (!autoBrowserClean) return;
    const browserIds = ['firefox_cache', 'edge_cache', 'brave_cache', 'opera_cache', 'chrome_cache', 'wer_crash'];
    const tick = async () => {
      try {
        const res = await window.pulseApi.runCleanup(browserIds);
        setLastAutoBrowserClean(new Date().toISOString());
        if (res.totalFreedMB > 0.1) {
          addHistory('Cleanup', 'Auto Internet Browsing Data Cleanup', `Automatically freed ${res.totalFreedMB} MB from C: drive.`, res.totalFreedMB);
          notify(`Auto Browser Cleaner freed ${res.totalFreedMB} MB`, 'info');
          runScanCleanup();
          refreshOverview();
        }
      } catch {}
    };
    const timer = setInterval(tick, autoBrowserIntervalMin * 60 * 1000);
    return () => clearInterval(timer);
  }, [autoBrowserClean, autoBrowserIntervalMin, addHistory, notify, runScanCleanup, refreshOverview]);

  // Action Handlers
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
      if (res.ok) notify('Update downloaded & verified. Launching installer...', 'success');
    } catch (err: unknown) {
      setUpdateError((err as Error).message || 'Update download failed.');
      setDownloadingUpdate(false);
    }
  };

  const handleToggleFocusBoost = async () => {
    setBusyAction('boost');
    try {
      const res = await window.pulseApi.toggleFocusBoost({
        enable: !focusBoostActive,
        previousPowerPlanGuid: prevPowerPlanGuid,
        customTargets,
        whitelist
      });
      if (res.active) {
        setFocusBoostActive(true);
        setPrevPowerPlanGuid(res.previousPowerPlanGuid || null);
        addHistory(
          'Parameter',
          'Focus / Game Boost Enabled',
          `Power Plan: ${res.activePowerPlan} • Killed ${res.killedCount} idle task(s) • Freed ${res.freedRamMB} MB RAM.`,
          res.freedRamMB
        );
        notify(`Focus Boost ON: ${res.activePowerPlan} • +${res.freedRamMB} MB RAM freed`, 'success');
      } else {
        setFocusBoostActive(false);
        addHistory('Parameter', 'Focus / Game Boost Restored', 'Restored previous Windows Power Plan.');
        notify('Focus Boost turned OFF — previous power plan restored.', 'info');
      }
      await Promise.all([refreshOverview(), runScanTasks()]);
    } catch (err: unknown) {
      notify(`Focus Boost error: ${(err as Error).message}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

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
      addHistory('Cleanup', 'Hard Cleanup (Deep Force Clean)', `Freed ${res.totalFreedMB} MB.${extras ? ' ' + extras : ''}`, res.totalFreedMB);
      notify(`Hard Cleanup complete: Freed ${res.totalFreedMB} MB${res.ramFreedMB > 0 ? ` + ${res.ramFreedMB} MB RAM` : ''}`, 'success');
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
      addHistory('RAM Boost', 'Working Set Memory Clean', `Trimmed ${res.processesTrimmed} processes (${res.freeBeforeMB} → ${res.freeAfterMB} MB).`, res.freedMB);
      notify(`RAM Boosted: +${res.freedMB} MB freed`, 'success');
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
      addHistory('Parameter', optimize ? 'App Timeouts Optimized' : 'App Timeouts Restored', optimize ? 'Hung=2000ms, WaitToKill=3000ms, Hooks=2000ms' : 'Restored defaults.');
      notify(optimize ? 'App hang & shutdown timeouts optimized!' : 'Timeouts restored.', 'success');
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
      addHistory('Parameter', disable ? 'Windows Tips & Explorer Ads Disabled' : 'Windows Tips Restored', 'Updated ContentDeliveryManager & Explorer settings.');
      notify(disable ? 'Windows tips & Explorer ads disabled!' : 'Windows tips restored.', 'success');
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
        res.killedCount > 0 ? `Terminated ${res.killedCount} task(s) (+${res.freedMB} MB RAM freed)` : res.skipped[0] || 'No tasks terminated',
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
        notify('Administrator privileges required — click "Restart as Admin" below.', 'warning');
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
    if (!res.ok) notify(res.error || 'Elevation canceled by user.', 'warning');
  };

  const handleExportReport = async (format: 'txt' | 'json') => {
    const content =
      format === 'json'
        ? JSON.stringify(
            {
              application: 'PulseTune v1.5.0',
              developer: 'Tanym Barakah — NIHAR TECHNOLOGIES',
              exportedAt: new Date().toISOString(),
              system: overview,
              liveTelemetry: telemetry,
              history
            },
            null,
            2
          )
        : [
            '====================================================',
            'PulseTune v1.5.0 — System Optimization Report',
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
    if (!res.canceled && res.filePath) notify(`Report saved to ${res.filePath}`, 'success');
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', bgcolor: 'background.default' }}>
        {/* Left Apple-Style Frosted Sidebar (Starts cleanly at Dashboard — no duplicate logo/company header) */}
        <Box
          sx={(t) => ({
            width: 244,
            flexShrink: 0,
            borderRight: `1px solid ${t.palette.divider}`,
            bgcolor: isDark ? 'rgba(18, 23, 33, 0.84)' : 'rgba(238, 242, 249, 0.82)',
            backdropFilter: 'blur(20px)',
            display: 'flex',
            flexDirection: 'column',
            px: 1.75,
            py: 2
          })}
        >
          <List sx={{ flexGrow: 1, p: 0, overflowY: 'auto' }}>
            {NAV_ITEMS.map((item) => {
              const selected = activeTab === item.id;
              return (
                <ListItemButton
                  key={item.id}
                  selected={selected}
                  onClick={() => setActiveTab(item.id)}
                  sx={{
                    position: 'relative',
                    borderRadius: 2.5,
                    mb: 0.5,
                    py: 0.9,
                    px: 1.5,
                    transition: 'all 180ms ease',
                    '&:hover': {
                      bgcolor: isDark ? 'rgba(255, 255, 255, 0.045)' : 'rgba(15, 23, 42, 0.04)'
                    },
                    '&.Mui-selected': {
                      bgcolor: isDark ? 'rgba(10, 132, 255, 0.16)' : 'rgba(0, 122, 255, 0.11)',
                      color: 'primary.main',
                      '& .MuiListItemIcon-root': { color: 'primary.main' },
                      '&::before': {
                        content: '""',
                        position: 'absolute',
                        left: 4,
                        top: '22%',
                        bottom: '22%',
                        width: 3,
                        borderRadius: 99,
                        bgcolor: 'primary.main'
                      }
                    }
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 32, color: 'text.secondary' }}>{item.icon}</ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    primaryTypographyProps={{ fontSize: 13.25, fontWeight: selected ? 700 : 500 }}
                  />
                </ListItemButton>
              );
            })}
          </List>

          <Divider sx={{ my: 1.5 }} />

          {/* Cleanly Aligned Standard / Administrator Mode Footer */}
          <Box
            sx={(t) => ({
              p: 1.25,
              borderRadius: 3,
              border: `1px solid ${t.palette.divider}`,
              bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.55)'
            })}
          >
            <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ mb: overview?.isAdmin ? 0 : 1 }}>
              <Box sx={{ color: overview?.isAdmin ? 'success.main' : 'text.secondary', display: 'flex' }}>
                {overview?.isAdmin ? <ShieldCheck size={16} /> : <User size={15} />}
              </Box>
              <Typography
                variant="caption"
                fontWeight={700}
                color={overview?.isAdmin ? 'success.main' : 'text.primary'}
              >
                {overview?.isAdmin ? 'Administrator Mode' : 'Standard User Mode'}
              </Typography>
            </Stack>
            {!overview?.isAdmin && (
              <Button
                fullWidth
                size="small"
                variant="contained"
                startIcon={<Shield size={13.5} />}
                onClick={handleRelaunchAdmin}
                sx={{ py: 0.6, fontSize: 12 }}
              >
                Restart as Admin
              </Button>
            )}
          </Box>
        </Box>

        {/* Main Content Area */}
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', minWidth: 0, height: '100%' }}>
          {/* Frosted Apple-Style Top Bar */}
          <Box
            sx={(t) => ({
              height: 60,
              px: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: `1px solid ${t.palette.divider}`,
              bgcolor: isDark ? 'rgba(18, 23, 33, 0.78)' : 'rgba(241, 245, 251, 0.80)',
              backdropFilter: 'blur(20px)',
              flexShrink: 0
            })}
          >
            <Typography variant="h6" fontWeight={700}>
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </Typography>

            <Stack direction="row" spacing={1.25} alignItems="center">
              {/* Show ONLY a borderless green upward arrow when an update is actually available */}
              {updateInfo?.updateAvailable && (
                <Tooltip title={`PulseTune v${updateInfo.latestVersion} update available — click to install`} arrow>
                  <IconButton
                    onClick={() => setUpdateDialogOpen(true)}
                    size="small"
                    sx={{
                      color: isDark ? '#30D158' : '#16A34A',
                      border: 'none',
                      bgcolor: 'transparent',
                      p: 0.75,
                      transition: 'transform 180ms ease, background-color 180ms ease',
                      '&:hover': {
                        bgcolor: isDark ? 'rgba(48, 209, 88, 0.12)' : 'rgba(22, 163, 74, 0.10)',
                        transform: 'translateY(-1px)'
                      }
                    }}
                    aria-label="Update Available"
                  >
                    <ArrowUp size={19} strokeWidth={2.4} />
                  </IconButton>
                </Tooltip>
              )}

              <AnimatedThemeToggle
                value={themeMode}
                isDark={isDark}
                onChange={(mode) => setThemeMode(mode)}
              />

              {/* Pure borderless Info (i) icon — no box/border placeholder */}
              <Tooltip title="About PulseTune & License" arrow>
                <IconButton
                  onClick={() => setInfoOpen(true)}
                  size="small"
                  sx={{
                    color: 'text.secondary',
                    border: 'none',
                    bgcolor: 'transparent',
                    p: 0.75,
                    transition: 'color 180ms ease, background-color 180ms ease',
                    '&:hover': {
                      color: 'primary.main',
                      bgcolor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.05)'
                    }
                  }}
                  aria-label="Developer Information"
                >
                  <Info size={19} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Box>

          {(busyAction || loadingOverview || scanningCleanup || scanningLarge || loadingApps) && (
            <LinearProgress sx={{ height: 3, borderRadius: 0 }} />
          )}

          <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 3 }}>
            <Box key={activeTab} sx={{ animation: 'ptFadeSlideIn 210ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            {activeTab === 'dashboard' && (
              <DashboardTab
                overview={overview}
                telemetry={telemetry}
                scan={scan}
                loadingOverview={loadingOverview}
                scanning={scanningCleanup}
                busyAction={busyAction}
                autoBrowserClean={autoBrowserClean}
                autoTaskGuard={autoTaskGuard}
                focusBoostActive={focusBoostActive}
                onRefresh={() => {
                  refreshOverview();
                  refreshLiveTelemetry();
                }}
                onQuickScan={runScanCleanup}
                onQuickSafeClean={handleQuickSafeClean}
                onOpenHardCleanup={() => setHardCleanOpen(true)}
                onToggleFocusBoost={handleToggleFocusBoost}
                onCleanRam={handleCleanRam}
                onOptimizeDrive={(letter, mediaType) => {
                  setActiveTab('admin');
                  handleRunAdminAction('optimize_drive', `Optimize ${letter}: (${mediaType})`, { drive: letter, mediaType });
                }}
                onGoToTab={setActiveTab}
                onRelaunchAdmin={handleRelaunchAdmin}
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
                scheduledMaint={scheduledMaint}
                lastScheduledMaint={lastScheduledMaint}
                drives={overview?.drives || []}
                largeFiles={largeFiles}
                scanningLarge={scanningLarge}
                onChangeScheduledMaint={(mode) => {
                  setScheduledMaint(mode);
                  notify(`Scheduled auto-maintenance set to: ${mode.toUpperCase()}`, 'info');
                }}
                onToggleAutoBrowserClean={(en) => {
                  setAutoBrowserClean(en);
                  notify(en ? `Auto Browser Cleaner enabled (every ${autoBrowserIntervalMin}m)` : 'Auto Browser Cleaner paused', 'info');
                }}
                onChangeAutoBrowserInterval={setAutoBrowserIntervalMin}
                onScan={runScanCleanup}
                onCleanIds={handleCleanIds}
                onOpenHardCleanup={() => setHardCleanOpen(true)}
                onScanLarge={handleScanLarge}
                onDeleteLarge={handleDeleteLarge}
                onNotify={notify}
                onLogHistory={(title, details, freedMB) => addHistory('Cleanup', title, details, freedMB)}
                onRefreshOverview={refreshOverview}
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
                onRelaunchAdmin={handleRelaunchAdmin}
                onNotify={notify}
                onLogHistory={(title, details) => addHistory('Parameter', title, details)}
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
                onNotify={notify}
                onLogHistory={(title, details) => addHistory('Task Killer', title, details)}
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

            {activeTab === 'network' && (
              <NetworkTab
                telemetry={telemetry}
                isAdmin={Boolean(overview?.isAdmin)}
                onRelaunchAdmin={handleRelaunchAdmin}
                onNotify={notify}
                onLogHistory={(title, details) => addHistory('Admin', title, details)}
              />
            )}

            {activeTab === 'hardware' && <HardwareTab telemetry={telemetry} />}

            {activeTab === 'admin' && (
              <AdminTab
                isAdmin={Boolean(overview?.isAdmin)}
                drives={overview?.drives || []}
                busyAction={busyAction}
                consoleLog={adminConsole}
                minimizeToTray={minimizeToTray}
                onToggleMinimizeToTray={(en) => {
                  setMinimizeToTray(en);
                  notify(en ? 'Minimize to System Tray enabled' : 'App will quit completely when closing window', 'info');
                }}
                onQuitApp={() => window.pulseApi.quitApp()}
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
      </Box>

      <DeveloperInfoDialog
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        onCheckUpdates={() => {
          setInfoOpen(false);
          handleCheckUpdates(true);
        }}
      />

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
