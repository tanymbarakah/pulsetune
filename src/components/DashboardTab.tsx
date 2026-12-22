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
  Clock,
  Globe,
  Flame
} from 'lucide-react';
import { CleanupScanResult, SystemOverview } from '../types';

interface Props {
  overview: SystemOverview | null;
  scan: CleanupScanResult | null;
  loadingOverview: boolean;
  scanning: boolean;
  busyAction: string | null;
  autoBrowserClean: boolean;
  autoTaskGuard: boolean;
  onRefresh: () => void;
  onQuickScan: () => void;
  onQuickSafeClean: () => void;
  onOpenHardCleanup: () => void;
  onCleanRam: () => void;
  onOptimizeDrive: (letter: string, mediaType: string) => void;
  onGoToTab: (tab: string) => void;
}

function formatMB(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

export const DashboardTab: React.FC<Props> = ({
  overview,
  scan,
  loadingOverview,
  scanning,
  busyAction,
  autoBrowserClean,
  autoTaskGuard,
  onRefresh,
  onQuickScan,
  onQuickSafeClean,
  onOpenHardCleanup,
  onCleanRam,
  onOptimizeDrive,
  onGoToTab
}) => {
  const statusColor =
    !scan
      ? 'info'
      : scan.status === 'action_needed'
      ? 'warning'
      : scan.status === 'moderate'
      ? 'primary'
      : 'success';

  const browserJunkMB = scan
    ? scan.items.filter((i) => i.category === 'Browsers').reduce((s, i) => s + i.sizeMB, 0)
    : 0;

  return (
    <Stack spacing={2.5}>
      {/* Hero Status Banner: Cleanup Needed vs Optimal */}
      <Card
        sx={(theme) => ({
          background:
            theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, rgba(14, 165, 233, 0.14) 0%, rgba(20, 184, 166, 0.08) 100%)'
              : 'linear-gradient(135deg, rgba(2, 132, 199, 0.08) 0%, rgba(13, 148, 136, 0.05) 100%)',
          borderColor:
            statusColor === 'success'
              ? 'success.main'
              : statusColor === 'warning'
              ? 'warning.main'
              : 'primary.main'
        })}
      >
        <CardContent sx={{ p: 3 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            alignItems={{ xs: 'flex-start', md: 'center' }}
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: 3.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  bgcolor:
                    statusColor === 'success'
                      ? 'success.main'
                      : statusColor === 'warning'
                      ? 'warning.main'
                      : 'primary.main',
                  color: '#fff',
                  flexShrink: 0
                }}
              >
                {scan?.status === 'optimal' ? <ShieldCheck size={30} /> : <AlertTriangle size={30} />}
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography variant="h5">
                    {scan ? scan.statusLabel : 'Scanning System Status...'}
                  </Typography>
                  {scan && (
                    <Chip
                      size="small"
                      color={statusColor}
                      label={
                        scan.status === 'optimal'
                          ? 'No Cleanup Needed'
                          : `${formatMB(scan.totalMB)} Reclaimable`
                      }
                    />
                  )}
                  {scan && scan.inUseMB >= 5 && (
                    <Chip
                      size="small"
                      variant="outlined"
                      color="default"
                      label={`${formatMB(scan.inUseMB)} In Use by Open Apps`}
                    />
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {scan
                    ? scan.statusMessage
                    : 'Analyzing C: drive caches, browser data, and temporary system files...'}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1.25 }} flexWrap="wrap" useFlexGap>
                  <Chip
                    size="small"
                    variant="outlined"
                    color="success"
                    icon={<CheckCircle2 size={14} />}
                    label={
                      overview?.tweaks.smoothAnimationsProtected !== false
                        ? 'Smooth Animations: Protected'
                        : 'Animations Modified'
                    }
                  />
                  <Chip
                    size="small"
                    variant="outlined"
                    icon={<Gauge size={14} />}
                    label={`Menu Delay: ${overview?.tweaks.menuShowDelay ?? '--'} ms`}
                  />
                  <Chip
                    size="small"
                    variant="outlined"
                    color={autoBrowserClean ? 'primary' : 'default'}
                    icon={<Globe size={14} />}
                    label={`Auto Browser Cleaner: ${autoBrowserClean ? 'ON' : 'OFF'}`}
                    onClick={() => onGoToTab('cleanup')}
                  />
                  <Chip
                    size="small"
                    variant="outlined"
                    color={autoTaskGuard ? 'secondary' : 'default'}
                    icon={<Zap size={14} />}
                    label={`Auto Task Killer: ${autoTaskGuard ? 'ON' : 'OFF'}`}
                    onClick={() => onGoToTab('tasks')}
                  />
                </Stack>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.25} flexShrink={0} flexWrap="wrap" useFlexGap>
              <Button
                variant="outlined"
                startIcon={<RefreshCw size={16} />}
                onClick={() => {
                  onRefresh();
                  onQuickScan();
                }}
                disabled={loadingOverview || scanning}
              >
                {scanning ? 'Scanning...' : 'Scan PC'}
              </Button>
              <Button
                variant="contained"
                startIcon={<Trash2 size={16} />}
                onClick={onQuickSafeClean}
                disabled={busyAction !== null || !scan || scan.totalMB < 0.1}
              >
                {busyAction === 'quick_clean' ? 'Cleaning...' : 'Safe Cleanup'}
              </Button>
              <Button
                variant="contained"
                color="error"
                startIcon={<Flame size={16} />}
                onClick={onOpenHardCleanup}
                disabled={busyAction !== null}
              >
                {busyAction === 'hard_clean' ? 'Deep Cleaning...' : 'Hard Cleanup'}
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* 4 Live Telemetry Cards */}
      <Grid container spacing={2}>
        {/* CPU Card */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  CPU Usage
                </Typography>
                <Box sx={{ color: 'primary.main' }}>
                  <Cpu size={20} />
                </Box>
              </Stack>
              <Typography variant="h4" sx={{ mb: 0.75 }}>
                {overview ? `${overview.cpuLoad}%` : '--'}
              </Typography>
              <LinearProgress
                variant="determinate"
                value={overview?.cpuLoad || 0}
                color={(overview?.cpuLoad || 0) > 85 ? 'error' : (overview?.cpuLoad || 0) > 65 ? 'warning' : 'primary'}
                sx={{ mb: 1.25 }}
              />
              <Typography variant="caption" color="text.secondary" noWrap display="block" title={overview?.cpuName}>
                {overview?.cpuName || 'Detecting processor...'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {overview ? `${overview.cpuCores} Cores / ${overview.cpuThreads} Threads` : ''}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* RAM Card + 1-Click Boost */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Memory (RAM)
                </Typography>
                <Box sx={{ color: 'secondary.main' }}>
                  <MemoryStick size={20} />
                </Box>
              </Stack>
              <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.75 }}>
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
                color={(overview?.ramPercent || 0) > 85 ? 'error' : (overview?.ramPercent || 0) > 70 ? 'warning' : 'secondary'}
                sx={{ mb: 1.25 }}
              />
              <Typography variant="caption" color="text.secondary" display="block">
                {overview
                  ? `${overview.ramUsedGB} GB used / ${overview.ramTotalGB} GB total`
                  : 'Reading memory...'}
              </Typography>
              <Typography variant="caption" color="success.main" fontWeight={600}>
                {overview ? `${overview.ramFreeGB} GB available` : ''}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Temperature Card */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  Thermal Sensors
                </Typography>
                <Box sx={{ color: 'warning.main' }}>
                  <Thermometer size={20} />
                </Box>
              </Stack>
              {overview && overview.temperatures.length > 0 ? (
                <>
                  <Typography variant="h4" sx={{ mb: 0.75 }}>
                    {overview.temperatures[0].celsius}°C
                  </Typography>
                  <Stack spacing={0.5}>
                    {overview.temperatures.slice(0, 3).map((t, idx) => (
                      <Stack key={idx} direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 155 }}>
                          {t.label}
                        </Typography>
                        <Chip
                          size="small"
                          label={`${t.celsius}°C`}
                          color={t.celsius >= 75 ? 'error' : t.celsius >= 55 ? 'warning' : 'success'}
                          sx={{ height: 20, fontSize: 11 }}
                        />
                      </Stack>
                    ))}
                  </Stack>
                </>
              ) : (
                <>
                  <Typography variant="h5" sx={{ mb: 0.75, color: 'text.secondary' }}>
                    {overview?.isAdmin ? 'No WMI Sensor' : 'Admin Required'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ lineHeight: 1.45 }}>
                    {overview?.isAdmin
                      ? 'Hardware does not expose standard ACPI/SMART thermal counters via WMI.'
                      : 'Windows restricts ACPI & SMART disk temperature queries in Standard User mode. Run as Admin to read sensors.'}
                  </Typography>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* System & Browsing Data Summary */}
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  System Overview
                </Typography>
                <Box sx={{ color: 'primary.main' }}>
                  <Clock size={20} />
                </Box>
              </Stack>
              <Typography variant="subtitle1" noWrap title={overview?.osCaption}>
                {overview?.osCaption?.replace('Microsoft ', '') || 'Windows'}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Host: {overview?.hostname || '--'} • Uptime: {overview?.uptime || '--'}
              </Typography>
              <Divider sx={{ my: 1 }} />
              <Stack spacing={0.5}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">Power Plan</Typography>
                  <Typography variant="caption" fontWeight={600} noWrap sx={{ maxWidth: 135 }}>
                    {overview?.powerPlan.activeName || '--'}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">C: Browser Data</Typography>
                  <Typography variant="caption" fontWeight={600} color={browserJunkMB > 100 ? 'warning.main' : 'success.main'}>
                    {formatMB(browserJunkMB)}
                  </Typography>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Storage & All Drives Health */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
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
            <Button size="small" variant="outlined" onClick={() => onGoToTab('largefiles')}>
              Find Large Junk Files
            </Button>
          </Stack>

          <Grid container spacing={2}>
            {(overview?.drives || []).map((d) => {
              const barColor = d.usedPercent > 88 ? 'error' : d.usedPercent > 72 ? 'warning' : 'primary';
              return (
                <Grid key={d.letter} size={{ xs: 12, md: 6 }}>
                  <Card
                    sx={(theme) => ({
                      height: '100%',
                      borderRadius: '16px',
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.025)' : 'rgba(15,23,42,0.015)'
                    })}
                  >
                    <CardContent sx={{ p: 2.5 }}>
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
