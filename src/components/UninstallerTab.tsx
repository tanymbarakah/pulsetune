import React, { useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  TextField,
  InputAdornment,
  Chip,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stepper,
  Step,
  StepLabel,
  Checkbox,
  FormControlLabel,
  Divider,
  LinearProgress,
  IconButton,
  Tabs,
  Tab
} from '@mui/material';
import {
  PackageX,
  Search,
  RefreshCw,
  Trash2,
  FolderOpen,
  Database,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  Shield,
  User,
  X,
  Play,
  SkipForward,
  ShoppingBag
} from 'lucide-react';
import {
  AppLeftoverScan,
  AppPurgeResult,
  AppxAppItem,
  InstalledApp,
  LeftoverRegistryItem
} from '../types';

interface Props {
  apps: InstalledApp[];
  loading: boolean;
  isAdmin: boolean;
  onRefresh: () => void;
  onRelaunchAdmin: () => void;
  onLogHistory: (title: string, details: string, freedMB?: number) => void;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
}

function formatMB(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  if (mb > 0) return `${mb.toFixed(1)} MB`;
  return '—';
}

export const UninstallerTab: React.FC<Props> = ({
  apps,
  loading,
  isAdmin,
  onRefresh,
  onRelaunchAdmin,
  onLogHistory,
  onNotify
}) => {
  const [mainSubTab, setMainSubTab] = useState(0);
  const [appxApps, setAppxApps] = useState<AppxAppItem[]>([]);
  const [loadingAppx, setLoadingAppx] = useState(false);
  const [removingAppx, setRemovingAppx] = useState<string | null>(null);
  const [appxQuery, setAppxQuery] = useState('');

  const [query, setQuery] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'user' | 'system'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'date'>('name');

  // Deep Uninstall Wizard State
  const [targetApp, setTargetApp] = useState<InstalledApp | null>(null);
  const [step, setStep] = useState<number>(0); // 0 = Official Uninstall, 1 = Review Leftovers, 2 = Done Report
  const [working, setWorking] = useState(false);
  const [stepStatusMsg, setStepStatusMsg] = useState<string>('');
  const [leftovers, setLeftovers] = useState<AppLeftoverScan | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [selectedRegIds, setSelectedRegIds] = useState<string[]>([]);
  const [createRestorePoint, setCreateRestorePoint] = useState(false);
  const [leftoverSubTab, setLeftoverSubTab] = useState<number>(0);
  const [purgeResult, setPurgeResult] = useState<AppPurgeResult | null>(null);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => {
        if (scopeFilter === 'user' && a.scope !== 'Current User') return false;
        if (scopeFilter === 'system' && a.scope === 'Current User') return false;
        if (!q) return true;
        return a.name.toLowerCase().includes(q) || a.publisher.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (sortBy === 'size') return b.sizeMB - a.sizeMB;
        if (sortBy === 'date') return (b.installDate || '').localeCompare(a.installDate || '');
        return a.name.localeCompare(b.name);
      });
  }, [apps, query, scopeFilter, sortBy]);

  const openWizard = (app: InstalledApp, skipToScan = false) => {
    setTargetApp(app);
    setStep(skipToScan ? 1 : 0);
    setStepStatusMsg('');
    setLeftovers(null);
    setSelectedFiles([]);
    setSelectedRegIds([]);
    setCreateRestorePoint(isAdmin);
    setLeftoverSubTab(0);
    setPurgeResult(null);
    if (skipToScan) {
      runDeepScan(app);
    }
  };

  const closeWizard = () => {
    if (working) return;
    setTargetApp(null);
  };

  const runDeepScan = async (app: InstalledApp) => {
    setWorking(true);
    setStep(1);
    setStepStatusMsg('Deep scanning installation folders, AppData, ProgramData, shortcuts, startup entries, and Windows Registry...');
    try {
      const scan = await window.pulseApi.scanAppLeftovers(app);
      setLeftovers(scan);
      setSelectedFiles(scan.files.filter((f) => f.selectedByDefault).map((f) => f.path));
      setSelectedRegIds(scan.registry.filter((r) => r.selectedByDefault).map((r) => r.id));
      setStepStatusMsg(
        `Scan complete: Found ${scan.files.length} leftover folder/file item(s) (${scan.totalSizeMB.toFixed(1)} MB) and ${scan.registry.length} registry setting(s).`
      );
    } catch (err: unknown) {
      setStepStatusMsg(`Deep scan error: ${(err as Error).message}`);
    } finally {
      setWorking(false);
    }
  };

  const handleRunOfficialUninstaller = async () => {
    if (!targetApp) return;
    setWorking(true);
    setStepStatusMsg(`Launching official uninstaller for ${targetApp.name}... Complete the app's uninstall prompt when it appears.`);
    try {
      const res = await window.pulseApi.runStandardUninstaller(targetApp);
      setStepStatusMsg(res.message);
      if (!res.canceled) {
        await runDeepScan(targetApp);
        onRefresh();
      } else {
        setWorking(false);
      }
    } catch (err: unknown) {
      setStepStatusMsg(`Error: ${(err as Error).message}`);
      setWorking(false);
    }
  };

  const loadAppxApps = async () => {
    setLoadingAppx(true);
    try {
      const res = await window.pulseApi.listAppxApps();
      setAppxApps(res.apps || []);
    } catch (err: unknown) {
      onNotify(`Store apps scan error: ${(err as Error).message}`, 'error');
    } finally {
      setLoadingAppx(false);
    }
  };

  const handleRemoveAppx = async (item: AppxAppItem) => {
    setRemovingAppx(item.packageFullName);
    try {
      const res = await window.pulseApi.removeAppxApp(item.packageFullName);
      if (res.ok) {
        onLogHistory(`Removed Store App: ${item.name}`, `Package: ${item.packageFullName}`);
        onNotify(`Removed ${item.name} successfully`, 'success');
        setAppxApps((prev) => prev.filter((a) => a.packageFullName !== item.packageFullName));
      } else {
        onNotify(res.message || 'Could not remove Store app', 'warning');
      }
    } finally {
      setRemovingAppx(null);
    }
  };

  const handlePurgeSelected = async () => {
    if (!targetApp || !leftovers) return;
    setWorking(true);
    setStepStatusMsg('Stopping running app processes and permanently purging leftover folders, data, and registry settings...');
    try {
      const regToDelete: LeftoverRegistryItem[] = leftovers.registry.filter((r) => selectedRegIds.includes(r.id));
      const res = await window.pulseApi.purgeAppLeftovers({
        filePaths: selectedFiles,
        registryItems: regToDelete,
        createRestorePoint: isAdmin && createRestorePoint,
        installLocation: targetApp.installLocation,
        appName: targetApp.name
      });
      setPurgeResult(res);
      setStep(2);
      onLogHistory(
        `Deep Uninstalled: ${targetApp.name}`,
        `Removed ${res.filesRemovedCount} folder/file item(s) and ${res.registryRemovedCount} registry setting(s).${
          res.failed.length ? ` (${res.failed.length} skipped/locked)` : ''
        }`,
        res.freedMB
      );
      onNotify(
        `${targetApp.name}: Purged ${res.filesRemovedCount} folder(s) & ${res.registryRemovedCount} registry item(s) (+${res.freedMB} MB)`,
        'success'
      );
      onRefresh();
    } catch (err: unknown) {
      setStepStatusMsg(`Purge error: ${(err as Error).message}`);
      onNotify(`Purge error: ${(err as Error).message}`, 'error');
    } finally {
      setWorking(false);
    }
  };

  const toggleFile = (p: string) => {
    setSelectedFiles((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const toggleReg = (id: string) => {
    setSelectedRegIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedFileMB = useMemo(() => {
    if (!leftovers) return 0;
    return leftovers.files.filter((f) => selectedFiles.includes(f.path)).reduce((s, f) => s + f.sizeMB, 0);
  }, [leftovers, selectedFiles]);

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ px: 2.5, py: 1.25 }}>
          <Tabs
            value={mainSubTab}
            onChange={(_e, v) => {
              setMainSubTab(v);
              if (v === 1 && appxApps.length === 0) loadAppxApps();
            }}
          >
            <Tab icon={<PackageX size={15} />} iconPosition="start" label={`Desktop Apps (${apps.length})`} />
            <Tab icon={<ShoppingBag size={15} />} iconPosition="start" label="Windows Store Bloatware (AppX)" />
          </Tabs>
        </CardContent>
      </Card>

      {mainSubTab === 1 && (
        <Stack spacing={2}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>Windows Store (AppX / UWP) Bloatware Remover</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Safely removes pre-installed Windows Store apps while permanently protecting Microsoft Store, Terminal, Paint, Calculator & system codecs
                  </Typography>
                </Box>
                <Button variant="outlined" size="small" startIcon={<RefreshCw size={14} />} onClick={loadAppxApps} disabled={loadingAppx}>
                  {loadingAppx ? 'Scanning...' : 'Refresh Store Apps'}
                </Button>
              </Stack>
              <TextField
                size="small"
                fullWidth
                placeholder="Search Store apps (e.g. Clipchamp, Bing, Xbox, Solitaire)..."
                value={appxQuery}
                onChange={(e) => setAppxQuery(e.target.value)}
                sx={{ mt: 2 }}
              />
            </CardContent>
          </Card>

          {loadingAppx && <LinearProgress />}

          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <TableContainer sx={{ maxHeight: 440 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell>Package Name</TableCell>
                      <TableCell>Version</TableCell>
                      <TableCell align="right">Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {appxApps
                      .filter((a) => !appxQuery.trim() || a.name.toLowerCase().includes(appxQuery.trim().toLowerCase()))
                      .map((a) => (
                        <TableRow key={a.packageFullName} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight={600}>{a.name}</Typography>
                            <Typography variant="caption" color="text.secondary">{a.packageFullName}</Typography>
                          </TableCell>
                          <TableCell><Typography variant="caption">{a.version}</Typography></TableCell>
                          <TableCell align="right">
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<Trash2 size={14} />}
                              disabled={removingAppx !== null}
                              onClick={() => handleRemoveAppx(a)}
                            >
                              {removingAppx === a.packageFullName ? 'Removing...' : 'Remove'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Stack>
      )}

      {mainSubTab === 0 && (
        <>
      {/* Header & Controls Card */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box sx={{ color: 'primary.main', display: 'flex' }}>
                <PackageX size={24} />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="h6">Pro Deep App Uninstaller</Typography>
                  <Chip size="small" color="primary" variant="outlined" label={`${apps.length} Installed`} />
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  Uninstalls software and deeply removes leftover folders, AppData/ProgramData files, shortcuts, startup hooks & changed Registry settings
                </Typography>
              </Box>
            </Stack>

            <Button
              variant="outlined"
              size="small"
              startIcon={<RefreshCw size={15} />}
              onClick={onRefresh}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Refresh List'}
            </Button>
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', sm: 'center' }}
            sx={{ mt: 2 }}
          >
            <TextField
              size="small"
              fullWidth
              placeholder="Search installed programs by name or publisher..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search size={16} />
                  </InputAdornment>
                )
              }}
            />

            <Stack direction="row" spacing={1} alignItems="center" flexShrink={0}>
              <Chip
                label="All"
                size="small"
                color={scopeFilter === 'all' ? 'primary' : 'default'}
                variant={scopeFilter === 'all' ? 'filled' : 'outlined'}
                onClick={() => setScopeFilter('all')}
              />
              <Chip
                label="User"
                size="small"
                color={scopeFilter === 'user' ? 'primary' : 'default'}
                variant={scopeFilter === 'user' ? 'filled' : 'outlined'}
                onClick={() => setScopeFilter('user')}
              />
              <Chip
                label="System"
                size="small"
                color={scopeFilter === 'system' ? 'primary' : 'default'}
                variant={scopeFilter === 'system' ? 'filled' : 'outlined'}
                onClick={() => setScopeFilter('system')}
              />
              <Select
                size="small"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'name' | 'size' | 'date')}
                sx={{ minWidth: 120, borderRadius: 2.5 }}
              >
                <MenuItem value="name">Sort: Name</MenuItem>
                <MenuItem value="size">Sort: Size</MenuItem>
                <MenuItem value="date">Sort: Date</MenuItem>
              </Select>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {!isAdmin && (
        <Alert
          severity="info"
          icon={<User size={18} />}
          sx={{ borderRadius: 3 }}
          action={
            <Button size="small" variant="outlined" color="inherit" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>
              Run as Admin
            </Button>
          }
        >
          Current User apps and HKCU settings can be deep-cleaned immediately. Run PulseTune as Administrator to also purge Program Files, ProgramData & HKLM registry leftovers.
        </Alert>
      )}

      {/* Installed Programs Table */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <TableContainer sx={{ maxHeight: 500 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Application</TableCell>
                  <TableCell>Publisher</TableCell>
                  <TableCell>Version</TableCell>
                  <TableCell>Size</TableCell>
                  <TableCell>Scope</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredApps.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                        {loading ? 'Discovering installed applications...' : 'No matching installed programs found.'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredApps.map((app) => (
                    <TableRow key={app.id} hover>
                      <TableCell>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="body2" fontWeight={600}>
                            {app.name}
                          </Typography>
                          {app.isProtected && (
                            <Chip size="small" color="warning" variant="outlined" label="Core Runtime" sx={{ height: 20, fontSize: 10.5 }} />
                          )}
                        </Stack>
                        {app.installLocation && (
                          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', maxWidth: 320 }}>
                            {app.installLocation}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {app.publisher || '—'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption">{app.version || '—'}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" fontWeight={600}>
                          {formatMB(app.sizeMB)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          variant="outlined"
                          label={app.scope === 'Current User' ? 'User' : 'System'}
                          color={app.scope === 'Current User' ? 'primary' : 'default'}
                          sx={{ height: 20, fontSize: 11 }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                          <Button
                            size="small"
                            variant="text"
                            onClick={() => openWizard(app, true)}
                          >
                            Leftovers
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<Trash2 size={14} />}
                            onClick={() => openWizard(app, false)}
                          >
                            Deep Uninstall
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* 3-Step Deep Uninstall & Leftover Purge Modal */}
      <Dialog
        open={Boolean(targetApp)}
        onClose={closeWizard}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4 } }}
      >
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1.5 }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Box sx={{ color: 'error.main', display: 'flex' }}>
              <PackageX size={22} />
            </Box>
            <Box>
              <Typography variant="h6" lineHeight={1.2}>
                Deep Uninstall — {targetApp?.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {targetApp?.publisher || 'Installed Application'} {targetApp?.version ? `• v${targetApp.version}` : ''}
              </Typography>
            </Box>
          </Stack>
          {!working && (
            <IconButton size="small" onClick={closeWizard} aria-label="Close">
              <X size={18} />
            </IconButton>
          )}
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 2.5 }}>
          <Stepper activeStep={step} sx={{ mb: 3 }}>
            <Step>
              <StepLabel>Official Uninstaller</StepLabel>
            </Step>
            <Step>
              <StepLabel>Review Leftover Data & Registry</StepLabel>
            </Step>
            <Step>
              <StepLabel>Deep Purge Report</StepLabel>
            </Step>
          </Stepper>

          {working && <LinearProgress sx={{ mb: 2 }} />}

          {stepStatusMsg && (
            <Alert severity={step === 2 ? 'success' : 'info'} sx={{ mb: 2, borderRadius: 2.5 }}>
              {stepStatusMsg}
            </Alert>
          )}

          {/* STEP 0: Official Uninstaller Launch */}
          {step === 0 && targetApp && (
            <Stack spacing={2}>
              {targetApp.isProtected && (
                <Alert severity="warning" icon={<ShieldAlert size={18} />} sx={{ borderRadius: 2.5 }}>
                  This looks like a core runtime or developer tool ({targetApp.name}). Make sure other apps do not depend on it before uninstalling.
                </Alert>
              )}

              <Typography variant="body2" color="text.secondary">
                <strong>Step 1:</strong> Run the application&apos;s official Windows uninstaller first. Once finished, PulseTune automatically runs a <strong>Deep Leftover Scan</strong> across AppData, ProgramData, Program Files, Shortcuts, Startup entries, and Windows Registry settings to eliminate every trace.
              </Typography>

              <Box
                sx={(t) => ({
                  p: 2,
                  borderRadius: 2.5,
                  border: `1px solid ${t.palette.divider}`,
                  bgcolor: t.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(15,23,42,0.02)'
                })}
              >
                <Typography variant="caption" color="text.secondary" fontWeight={700} display="block">
                  UNINSTALL COMMAND
                </Typography>
                <Typography variant="caption" sx={{ fontFamily: 'Consolas, monospace', wordBreak: 'break-all' }}>
                  {targetApp.uninstallString || targetApp.quietUninstallString || 'N/A'}
                </Typography>
              </Box>
            </Stack>
          )}

          {/* STEP 1: Leftover Files & Registry Review */}
          {step === 1 && leftovers && !working && (
            <Stack spacing={2}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap>
                <Tabs value={leftoverSubTab} onChange={(_e, v) => setLeftoverSubTab(v)}>
                  <Tab
                    icon={<FolderOpen size={15} />}
                    iconPosition="start"
                    label={`Folders & Files (${leftovers.files.length} • ${selectedFileMB.toFixed(1)} MB)`}
                  />
                  <Tab
                    icon={<Database size={15} />}
                    iconPosition="start"
                    label={`Registry Settings (${leftovers.registry.length})`}
                  />
                </Tabs>

                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={createRestorePoint && isAdmin}
                      disabled={!isAdmin}
                      onChange={(e) => setCreateRestorePoint(e.target.checked)}
                    />
                  }
                  label={
                    <Typography variant="caption" fontWeight={600}>
                      Create Restore Point {!isAdmin && '(Admin)'}
                    </Typography>
                  }
                />
              </Stack>

              {leftoverSubTab === 0 && (
                <Box sx={{ maxHeight: 280, overflowY: 'auto' }}>
                  {leftovers.files.length === 0 ? (
                    <Alert severity="success" icon={<CheckCircle2 size={18} />} sx={{ borderRadius: 2.5 }}>
                      No leftover folders or data files found on disk!
                    </Alert>
                  ) : (
                    <Stack divider={<Divider flexItem />}>
                      {leftovers.files.map((f) => (
                        <Stack
                          key={f.id}
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          sx={{ py: 1 }}
                        >
                          <Stack direction="row" spacing={1} alignItems="flex-start" sx={{ minWidth: 0, flex: 1 }}>
                            <Checkbox
                              size="small"
                              checked={selectedFiles.includes(f.path)}
                              onChange={() => toggleFile(f.path)}
                              sx={{ mt: -0.5 }}
                            />
                            <Box sx={{ minWidth: 0 }}>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Chip size="small" label={f.category} variant="outlined" sx={{ height: 20, fontSize: 10.5 }} />
                                <Typography variant="caption" color="text.secondary">
                                  {f.fileCount} item(s)
                                </Typography>
                              </Stack>
                              <Typography variant="caption" sx={{ wordBreak: 'break-all', display: 'block', mt: 0.25 }}>
                                {f.path}
                              </Typography>
                            </Box>
                          </Stack>
                          <Chip size="small" label={formatMB(f.sizeMB)} sx={{ ml: 1 }} />
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Box>
              )}

              {leftoverSubTab === 1 && (
                <Box sx={{ maxHeight: 280, overflowY: 'auto' }}>
                  {leftovers.registry.length === 0 ? (
                    <Alert severity="success" icon={<CheckCircle2 size={18} />} sx={{ borderRadius: 2.5 }}>
                      No leftover Windows Registry settings or startup entries found!
                    </Alert>
                  ) : (
                    <Stack divider={<Divider flexItem />}>
                      {leftovers.registry.map((r) => (
                        <Stack key={r.id} direction="row" spacing={1} alignItems="flex-start" sx={{ py: 1 }}>
                          <Checkbox
                            size="small"
                            checked={selectedRegIds.includes(r.id)}
                            onChange={() => toggleReg(r.id)}
                            sx={{ mt: -0.5 }}
                          />
                          <Box sx={{ minWidth: 0 }}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Chip size="small" color="primary" variant="outlined" label={r.category} sx={{ height: 20, fontSize: 10.5 }} />
                              <Chip size="small" label={r.kind === 'value' ? `Value: ${r.valueName}` : 'Registry Key'} sx={{ height: 20, fontSize: 10.5 }} />
                            </Stack>
                            <Typography variant="caption" sx={{ fontFamily: 'Consolas, monospace', wordBreak: 'break-all', display: 'block', mt: 0.25 }}>
                              {r.path}{r.valueName ? ` -> ${r.valueName}` : ''}
                            </Typography>
                          </Box>
                        </Stack>
                      ))}
                    </Stack>
                  )}
                </Box>
              )}

              <Stack direction="row" spacing={1} alignItems="center">
                <ShieldCheck size={15} />
                <Typography variant="caption" color="text.secondary">
                  System directories, root hives, and unrelated apps are strictly protected by PulseTune&apos;s safety guardrails.
                </Typography>
              </Stack>
            </Stack>
          )}

          {/* STEP 2: Completion Report */}
          {step === 2 && purgeResult && (
            <Stack spacing={2}>
              <Alert severity="success" icon={<CheckCircle2 size={20} />} sx={{ borderRadius: 2.5 }}>
                <Typography variant="body2" fontWeight={700}>
                  Deep Purge Complete for {targetApp?.name}!
                </Typography>
                <Typography variant="caption">
                  Permanently removed <strong>{purgeResult.filesRemovedCount}</strong> leftover folder/file item(s) ({purgeResult.freedMB} MB freed) and <strong>{purgeResult.registryRemovedCount}</strong> Windows Registry setting(s).
                  {purgeResult.restorePointCreated ? ' System Restore Point was created beforehand.' : ''}
                </Typography>
              </Alert>

              {purgeResult.failed.length > 0 && (
                <Alert
                  severity="warning"
                  sx={{ borderRadius: 2.5 }}
                  action={
                    !isAdmin ? (
                      <Button size="small" variant="outlined" color="inherit" onClick={onRelaunchAdmin}>
                        Restart as Admin
                      </Button>
                    ) : undefined
                  }
                >
                  <Typography variant="caption" fontWeight={700} display="block">
                    {purgeResult.failed.length} item(s) could not be removed (locked or require Admin):
                  </Typography>
                  {purgeResult.failed.slice(0, 6).map((f, i) => (
                    <Typography key={i} variant="caption" display="block">
                      • {f.item} — {f.reason}
                    </Typography>
                  ))}
                </Alert>
              )}
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2.5, justifyContent: 'space-between' }}>
          <Box>
            {step === 0 && targetApp && (
              <Button
                size="small"
                variant="text"
                startIcon={<SkipForward size={15} />}
                disabled={working}
                onClick={() => runDeepScan(targetApp)}
              >
                Skip to Deep Leftover Scan
              </Button>
            )}
          </Box>

          <Stack direction="row" spacing={1}>
            {!working && <Button onClick={closeWizard}>{step === 2 ? 'Done' : 'Cancel'}</Button>}

            {step === 0 && (
              <Button
                variant="contained"
                color="error"
                startIcon={<Play size={15} />}
                disabled={working}
                onClick={handleRunOfficialUninstaller}
              >
                Run Official Uninstaller & Deep Scan
              </Button>
            )}

            {step === 1 && leftovers && (
              <Button
                variant="contained"
                color="error"
                startIcon={<Trash2 size={15} />}
                disabled={working || (selectedFiles.length === 0 && selectedRegIds.length === 0)}
                onClick={handlePurgeSelected}
              >
                Purge Selected ({selectedFiles.length} Files, {selectedRegIds.length} Registry)
              </Button>
            )}
          </Stack>
        </DialogActions>
      </Dialog>
        </>
      )}
    </Stack>
  );
};
