import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  LinearProgress,
  Grid2 as Grid,
  Divider,
  Tooltip
} from '@mui/material';
import {
  Cpu,
  Monitor,
  MemoryStick,
  HardDrive,
  Thermometer,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  Trash2,
  Zap,
  Gauge,
  CheckCircle2,
  Wrench,
  Flame,
  Rocket,
  Wifi,
  ArrowDown,
  ArrowUp,
  Shield
} from 'lucide-react';
import { CleanupScanResult, LiveTelemetry, SystemOverview } from '../types';

interface Props {
  overview: SystemOverview | null;
  telemetry: LiveTelemetry | null;
  scan: CleanupScanResult | null;
  loadingOverview: boolean;
  scanning: boolean;
  busyAction: string | null;
  autoBrowserClean: boolean;
  autoTaskGuard: boolean;
  focusBoostActive: boolean;
  onRefresh: () => void;
  onQuickScan: () => void;
  onQuickSafeClean: () => void;
  onOpenHardCleanup: () => void;
  onToggleFocusBoost: () => void;
  onCleanRam: () => void;
  onOptimizeDrive: (letter: string, mediaType: string) => void;
  onGoToTab: (tab: string) => void;
  onRelaunchAdmin: () => void;
}

function formatMB(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

function fmtSpeed(kb: number): string {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB/s`;
  return `${kb.toFixed(0)} KB/s`;
}

function tempColor(c: number): 'success' | 'warning' | 'error' {
  if (c >= 78) return 'error';
  if (c >= 60) return 'warning';
  return 'success';
}

export const DashboardTab: React.FC<Props> = ({
  overview,
  telemetry,
  scan,
  loadingOverview,
  scanning,
  busyAction,
  autoBrowserClean,
  autoTaskGuard,
  focusBoostActive,
  onRefresh,
  onQuickScan,
  onQuickSafeClean,
  onOpenHardCleanup,
  onToggleFocusBoost,
  onCleanRam,
  onOptimizeDrive,
  onGoToTab,
  onRelaunchAdmin
}) => {
  const statusTone =
    !scan
      ? 'primary'
      : scan.status === 'action_needed'
      ? 'warning'
      : scan.status === 'moderate'
      ? 'primary'
      : 'success';

  const cpuLoad = telemetry?.cpuLoad ?? overview?.cpuLoad ?? 0;
  const cpuTemp = telemetry?.cpuTempC ?? overview?.temperatures?.[0]?.celsius ?? null;
  const cpuTempNeedsAdmin = Boolean(telemetry?.cpuTempNeedsAdmin && cpuTemp === null && !overview?.isAdmin);
  const gpuLoad = telemetry?.gpuLoad ?? 0;
  const gpuTemp = telemetry?.gpuTempC ?? null;
  const gpuName = telemetry?.gpuName || 'Graphics Processor';

  return (
    <Stack spacing={2.5}>
      {/* Sophisticated Two-Tier Apple Hero Status Card */}
      <Card
        sx={(theme) => ({
          overflow: 'hidden',
          background:
            theme.palette.mode === 'dark'
              ? statusTone === 'success'
                ? 'linear-gradient(135deg, rgba(48, 209, 88, 0.08) 0%, rgba(20, 26, 38, 0.92) 55%)'
                : statusTone === 'warning'
                ? 'linear-gradient(135deg, rgba(255, 159, 10, 0.10) 0%, rgba(20, 26, 38, 0.92) 55%)'
                : 'linear-gradient(135deg, rgba(10, 132, 255, 0.10) 0%, rgba(20, 26, 38, 0.92) 55%)'
              : statusTone === 'success'
              ? 'linear-gradient(135deg, rgba(22, 163, 74, 0.065) 0%, rgba(248, 250, 253, 0.95) 55%)'
              : statusTone === 'warning'
              ? 'linear-gradient(135deg, rgba(217, 119, 6, 0.075) 0%, rgba(248, 250, 253, 0.95) 55%)'
              : 'linear-gradient(135deg, rgba(0, 122, 255, 0.07) 0%, rgba(248, 250, 253, 0.95) 55%)'
        })}
      >
        {/* Tier 1: Clean Status Summary + Uniform Primary Action Bar */}
        <Box sx={{ px: 3, pt: 2.75, pb: 2.25 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
            spacing={2.5}
          >
            <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
              <Box
                sx={(t) => ({
                  width: 48,
                  height: 48,
                  borderRadius: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  bgcolor:
                    statusTone === 'success'
                      ? t.palette.mode === 'dark'
                        ? 'rgba(48, 209, 88, 0.16)'
                        : 'rgba(22, 163, 74, 0.12)'
                      : statusTone === 'warning'
                      ? t.palette.mode === 'dark'
                        ? 'rgba(255, 159, 10, 0.18)'
                        : 'rgba(217, 119, 6, 0.14)'
                      : t.palette.mode === 'dark'
                      ? 'rgba(10, 132, 255, 0.18)'
                      : 'rgba(0, 122, 255, 0.12)',
                  color: `${statusTone}.main`,
                  border: `1px solid ${t.palette.divider}`
                })}
              >
                {scan?.status === 'optimal' ? <ShieldCheck size={24} /> : <AlertTriangle size={24} />}
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography variant="h5" sx={{ lineHeight: 1.2 }}>
                    {scan ? scan.statusLabel : 'Scanning System Status...'}
                  </Typography>
                  {scan && (
                    <Chip
                      size="small"
                      color={statusTone}
                      label={
                        scan.status === 'optimal'
                          ? 'Optimal'
                          : `${formatMB(scan.totalMB)} Reclaimable`
                      }
                      sx={{ height: 24 }}
                    />
                  )}
                  {scan && scan.inUseMB >= 5 && (
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      • {formatMB(scan.inUseMB)} active in open apps
                    </Typography>
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {scan
                    ? scan.statusMessage
                    : 'Analyzing drives, browser caches, and temporary system files...'}
                </Typography>
              </Box>
            </Stack>

            {/* Uniform 3-Button Brand Action Cluster */}
            <Stack direction="row" spacing={1.25} flexShrink={0} alignItems="center">
              <Button
                variant="outlined"
                startIcon={<RefreshCw size={15} />}
                onClick={() => {
                  onRefresh();
                  onQuickScan();
                }}
                disabled={loadingOverview || scanning}
                sx={{ height: 38, px: 2 }}
              >
                {scanning ? 'Scanning...' : 'Scan System'}
              </Button>
              <Button
                variant="contained"
                color="primary"
                startIcon={<Trash2 size={15} />}
                onClick={onQuickSafeClean}
                disabled={busyAction !== null || !scan || scan.totalMB < 0.1}
                sx={{ height: 38, px: 2 }}
              >
                {busyAction === 'quick_clean' ? 'Cleaning...' : 'Safe Cleanup'}
              </Button>
              <Button
                variant="outlined"
                color="error"
                startIcon={<Flame size={15} />}
                onClick={onOpenHardCleanup}
                disabled={busyAction !== null}
                sx={{ height: 38, px: 2 }}
              >
                {busyAction === 'hard_clean' ? 'Cleaning...' : 'Hard Cleanup'}
              </Button>
            </Stack>
          </Stack>
        </Box>

        <Divider />

        {/* Tier 2: Crisp 4-Column Status & Focus Boost Footer Bar */}
        <Box
          sx={(t) => ({
            px: 3,
            py: 1.5,
            bgcolor: t.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.02)' : 'rgba(15, 23, 42, 0.02)',
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', md: '1fr 1fr 1.2fr auto' },
            gap: 2,
            alignItems: 'center'
          })}
        >
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ color: 'success.main', display: 'flex' }}>
              <CheckCircle2 size={15} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.1 }}>
                Smooth Animations
              </Typography>
              <Typography variant="caption" fontWeight={700} color="success.main">
                Protected
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            onClick={() => onGoToTab('parameters')}
            sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
          >
            <Box sx={{ color: 'primary.main', display: 'flex' }}>
              <Gauge size={15} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.1 }}>
                Context Menu Delay
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                {overview?.tweaks.menuShowDelay ?? '--'} ms
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            onClick={() => onGoToTab('tasks')}
            sx={{ cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
          >
            <Box sx={{ color: autoTaskGuard || autoBrowserClean ? 'secondary.main' : 'text.secondary', display: 'flex' }}>
              <Zap size={15} />
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.1 }}>
                Auto Guards
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                Browser {autoBrowserClean ? 'ON' : 'OFF'} • Tasks {autoTaskGuard ? 'ON' : 'OFF'}
              </Typography>
            </Box>
          </Stack>

          <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
            <Button
              size="small"
              variant={focusBoostActive ? 'contained' : 'outlined'}
              color="primary"
              startIcon={<Rocket size={14} />}
              onClick={onToggleFocusBoost}
              disabled={busyAction !== null}
              sx={{ borderRadius: '999px', px: 2, height: 32, fontSize: 12 }}
            >
              {focusBoostActive ? 'Focus Boost Active' : 'Focus Boost'}
            </Button>
          </Box>
        </Box>
      </Card>

      {/* 4 Live Telemetry Cards: CPU (+Temp), GPU (+Temp), RAM (+Clean), Network & System */}
      <Grid container spacing={2}>
        {/* CPU Usage + CPU Temperature */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.25 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  CPU Usage & Temp
                </Typography>
                <Box sx={{ color: 'primary.main' }}>
                  <Cpu size={19} />
                </Box>
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="h4">{cpuLoad}%</Typography>
                {cpuTemp !== null ? (
                  <Tooltip title={`CPU Sensor: ${telemetry?.cpuTempSource || telemetry?.tempSource || 'Hardware'}`}>
                    <Chip
                      size="small"
                      icon={<Thermometer size={13} />}
                      color={tempColor(cpuTemp)}
                      label={`${cpuTemp}°C`}
                    />
                  </Tooltip>
                ) : cpuTempNeedsAdmin ? (
                  <Tooltip title="AMD Ryzen Master sensor requires Administrator mode — click to enable">
                    <Chip
                      size="small"
                      icon={<Shield size={12} />}
                      color="primary"
                      variant="outlined"
                      label="Admin Temp"
                      onClick={onRelaunchAdmin}
                      sx={{ cursor: 'pointer' }}
                    />
                  </Tooltip>
                ) : (
                  <Tooltip title="Run as Administrator or start LibreHardwareMonitor to read CPU package temperature">
                    <Chip
                      size="small"
                      icon={<Thermometer size={13} />}
                      variant="outlined"
                      label="Sensor Off"
                    />
                  </Tooltip>
                )}
              </Stack>
              <LinearProgress
                variant="determinate"
                value={cpuLoad}
                color={cpuLoad > 85 ? 'error' : cpuLoad > 65 ? 'warning' : 'primary'}
                sx={{ mb: 1.25 }}
              />
              <Typography variant="caption" color="text.secondary" noWrap display="block" title={overview?.cpuName}>
                {overview?.cpuName || 'Detecting processor...'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {overview ? `${overview.cpuCores} Cores / ${overview.cpuThreads} Threads` : ''}
                {telemetry?.cpuTempSource ? ` • ${telemetry.cpuTempSource}` : ''}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* GPU Usage + GPU Temperature */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.25 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  GPU Usage & Temp
                </Typography>
                <Box sx={{ color: 'secondary.main' }}>
                  <Monitor size={19} />
                </Box>
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="h4">{gpuLoad}%</Typography>
                <Tooltip title={gpuTemp !== null ? `GPU Sensor (${telemetry?.tempSource || 'Hardware'})` : 'GPU temperature sensor unavailable'}>
                  <Chip
                    size="small"
                    icon={<Thermometer size={13} />}
                    color={gpuTemp !== null ? tempColor(gpuTemp) : 'default'}
                    variant={gpuTemp !== null ? 'filled' : 'outlined'}
                    label={gpuTemp !== null ? `${gpuTemp}°C` : 'Sensor Off'}
                  />
                </Tooltip>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={gpuLoad}
                color={gpuLoad > 85 ? 'error' : gpuLoad > 65 ? 'warning' : 'secondary'}
                sx={{ mb: 1.25 }}
              />
              <Typography variant="caption" color="text.secondary" noWrap display="block" title={gpuName}>
                {gpuName}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {telemetry?.tempSource ? `Live Sensor: ${telemetry.tempSource}` : 'Live 3D Engine Load'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* RAM Card + 1-Click Clean */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.25 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Memory (RAM)
                </Typography>
                <Box sx={{ color: 'primary.main' }}>
                  <MemoryStick size={19} />
                </Box>
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="h4">
                  {overview ? `${overview.ramPercent}%` : '--'}
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={onCleanRam}
                  disabled={busyAction !== null}
                  sx={{ py: 0.25, px: 1.25, minWidth: 0, fontSize: 12 }}
                >
                  {busyAction === 'ram' ? 'Freeing...' : 'Clean RAM'}
                </Button>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={overview?.ramPercent || 0}
                color={(overview?.ramPercent || 0) > 85 ? 'error' : (overview?.ramPercent || 0) > 70 ? 'warning' : 'primary'}
                sx={{ mb: 1.25 }}
              />
              <Typography variant="caption" color="text.secondary" display="block">
                {overview ? `${overview.ramUsedGB} GB used / ${overview.ramTotalGB} GB total` : 'Reading memory...'}
              </Typography>
              <Typography variant="caption" color="success.main" fontWeight={600}>
                {overview ? `${overview.ramFreeGB} GB available` : ''}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Live Network & System Card */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.25 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Network & System
                </Typography>
                <Box sx={{ color: 'primary.main' }}>
                  <Wifi size={19} />
                </Box>
              </Stack>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <ArrowDown size={14} />
                  <Typography variant="subtitle1" fontWeight={700}>
                    {fmtSpeed(telemetry?.netDownKB || 0)}
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <ArrowUp size={14} />
                  <Typography variant="subtitle1" fontWeight={700} color="text.secondary">
                    {fmtSpeed(telemetry?.netUpKB || 0)}
                  </Typography>
                </Stack>
              </Stack>
              <Divider sx={{ my: 1 }} />
              <Stack spacing={0.35}>
                <Typography variant="caption" color="text.secondary" noWrap>
                  <strong>OS:</strong> {overview?.osCaption?.replace('Microsoft ', '') || 'Windows'}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap>
                  <strong>Power:</strong> {overview?.powerPlan.activeName || '--'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  <strong>Uptime:</strong> {overview?.uptime || '--'}
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Storage & All Drives Health */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1.5} sx={{ mb: 2 }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <HardDrive size={20} />
              <Box>
                <Typography variant="h6" lineHeight={1.2}>
                  Storage & Drive Health
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Real-time capacity, health status, and one-click TRIM / Defrag optimization across all drives
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button size="small" variant="outlined" onClick={() => onGoToTab('cleanup')}>
                Disk Analyzer & Duplicates
              </Button>
              <Button size="small" variant="outlined" onClick={() => onGoToTab('hardware')}>
                SMART Health
              </Button>
            </Stack>
          </Stack>

          <Grid container spacing={2}>
            {(overview?.drives || []).map((d) => {
              const barColor = d.usedPercent > 88 ? 'error' : d.usedPercent > 72 ? 'warning' : 'primary';
              return (
                <Grid key={d.letter} size={{ xs: 12, md: 6 }}>
                  <Card
                    sx={(theme) => ({
                      height: '100%',
                      borderRadius: '14px',
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.55)'
                    })}
                  >
                    <CardContent sx={{ p: 2.25 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="subtitle1" fontWeight={700}>
                            Local Disk ({d.letter}:)
                          </Typography>
                          <Chip size="small" label={d.mediaType} variant="outlined" sx={{ height: 22 }} />
                          <Chip
                            size="small"
                            label={d.healthStatus}
                            color={d.healthStatus === 'Healthy' || d.healthStatus === 'OK' ? 'success' : 'warning'}
                            sx={{ height: 22 }}
                          />
                        </Stack>
                        <Tooltip title={d.mediaType === 'SSD' ? 'Run SSD Re-TRIM (Admin)' : 'Run HDD Defrag (Admin)'}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Wrench size={14} />}
                            onClick={() => onOptimizeDrive(d.letter, d.mediaType)}
                            disabled={busyAction !== null}
                          >
                            {d.mediaType === 'SSD' ? 'TRIM' : 'Defrag'}
                          </Button>
                        </Tooltip>
                      </Stack>
                      <LinearProgress variant="determinate" value={d.usedPercent} color={barColor} sx={{ mb: 1.25 }} />
                      <Stack direction="row" justifyContent="space-between">
                        <Typography variant="caption" color="text.secondary">
                          Used: <strong>{d.usedGB} GB</strong> / {d.totalGB} GB ({d.usedPercent}%)
                        </Typography>
                        <Typography variant="caption" color="success.main" fontWeight={600}>
                          {d.freeGB} GB Free
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </CardContent>
      </Card>
    </Stack>
  );
};
