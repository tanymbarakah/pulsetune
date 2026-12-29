import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Alert,
  Grid2 as Grid,
  Chip
} from '@mui/material';
import {
  Shield,
  ShieldCheck,
  User,
  Wifi,
  DownloadCloud,
  HardDrive,
  Wrench,
  ArchiveRestore,
  Terminal,
  PanelBottomClose,
  Power
} from 'lucide-react';
import { Switch, FormControlLabel } from '@mui/material';
import { DriveInfo } from '../types';

interface Props {
  isAdmin: boolean;
  drives: DriveInfo[];
  busyAction: string | null;
  consoleLog: string;
  minimizeToTray: boolean;
  onToggleMinimizeToTray: (enabled: boolean) => void;
  onQuitApp: () => void;
  onRelaunchAdmin: () => void;
  onRunAdminAction: (action: string, label: string, payload?: Record<string, unknown>) => void;
}

export const AdminTab: React.FC<Props> = ({
  isAdmin,
  drives,
  busyAction,
  consoleLog,
  minimizeToTray,
  onToggleMinimizeToTray,
  onQuitApp,
  onRelaunchAdmin,
  onRunAdminAction
}) => {
  return (
    <Stack spacing={2.5}>
      <Alert
        severity={isAdmin ? 'success' : 'warning'}
        icon={isAdmin ? <ShieldCheck size={20} /> : <User size={20} />}
        sx={{ borderRadius: 3 }}
        action={
          !isAdmin ? (
            <Button variant="contained" color="primary" size="small" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>
              Restart as Administrator
            </Button>
          ) : undefined
        }
      >
        <Typography variant="body2" fontWeight={700}>
          {isAdmin ? 'Running with Administrator Privileges' : 'Running in Standard User Mode'}
        </Typography>
        <Typography variant="caption">
          {isAdmin
            ? 'All system-level maintenance tools (DNS Flush, Windows Update Cache, SSD TRIM/HDD Defrag, DISM & SFC, Restore Point) are unlocked.'
            : 'Click "Restart as Administrator (UAC)" to elevate PulseTune via official Windows UAC prompt and unlock system maintenance tools.'}
        </Typography>
      </Alert>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                <Wifi size={20} />
                <Typography variant="subtitle1" fontWeight={700}>Flush DNS Resolver Cache</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Clears stale DNS records (`ipconfig /flushdns`) to speed up website lookups and resolve stale network routing.
              </Typography>
              <Button
                variant="outlined"
                size="small"
                disabled={busyAction !== null}
                onClick={() => onRunAdminAction('flush_dns', 'Flush DNS Cache')}
              >
                {busyAction === 'flush_dns' ? 'Flushing...' : 'Flush DNS Now'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                <DownloadCloud size={20} />
                <Typography variant="subtitle1" fontWeight={700}>Windows Update Download Cache</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Safely pauses `wuauserv`/`bits`, purges `C:\Windows\SoftwareDistribution\Download`, and restarts services.
              </Typography>
              <Button
                variant="outlined"
                size="small"
                disabled={busyAction !== null}
                onClick={() => onRunAdminAction('wu_cache', 'Windows Update Cache Cleanup')}
              >
                {busyAction === 'wu_cache' ? 'Cleaning...' : 'Clean Update Cache'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                <Wrench size={20} />
                <Typography variant="subtitle1" fontWeight={700}>System File Integrity (DISM & SFC)</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Runs `DISM /CheckHealth` and `sfc /scannow` to verify and automatically repair corrupted Windows system files.
              </Typography>
              <Button
                variant="outlined"
                size="small"
                disabled={busyAction !== null}
                onClick={() => onRunAdminAction('dism_sfc', 'DISM & SFC System Integrity Scan')}
              >
                {busyAction === 'dism_sfc' ? 'Scanning (may take minutes)...' : 'Run DISM & SFC'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                <ArchiveRestore size={20} />
                <Typography variant="subtitle1" fontWeight={700}>Create Windows Restore Point</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Creates an official Windows System Restore Point (`PulseTune Safety Point`) on C: before major maintenance.
              </Typography>
              <Button
                variant="outlined"
                size="small"
                disabled={busyAction !== null}
                onClick={() => onRunAdminAction('restore_point', 'Create System Restore Point')}
              >
                {busyAction === 'restore_point' ? 'Creating...' : 'Create Restore Point'}
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Per-Drive TRIM / Defrag */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
            <HardDrive size={20} />
            <Typography variant="subtitle1" fontWeight={700}>Per-Drive Optimization (SSD TRIM / HDD Defrag)</Typography>
          </Stack>
          <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
            {drives.map((d) => (
              <Button
                key={d.letter}
                variant="outlined"
                size="small"
                disabled={busyAction !== null}
                onClick={() =>
                  onRunAdminAction('optimize_drive', `Optimize ${d.letter}: (${d.mediaType})`, {
                    drive: d.letter,
                    mediaType: d.mediaType
                  })
                }
              >
                {d.letter}: — {d.mediaType === 'SSD' ? 'Re-TRIM SSD' : 'Defrag HDD'}
              </Button>
            ))}
          </Stack>
        </CardContent>
      </Card>

      {/* System Tray & Background Settings */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <PanelBottomClose size={20} />
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>System Tray & Background Mode</Typography>
                <Typography variant="caption" color="text.secondary">
                  Keep Auto Task Killer, Auto Browser Cleaner & Update Notifier running quietly in the Windows System Tray when closing the window
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <FormControlLabel
                control={<Switch checked={minimizeToTray} onChange={(e) => onToggleMinimizeToTray(e.target.checked)} />}
                label={<Typography variant="body2" fontWeight={600}>Minimize to Tray</Typography>}
              />
              <Button size="small" variant="outlined" color="error" startIcon={<Power size={14} />} onClick={onQuitApp}>
                Quit App
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Console Output */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
            <Stack direction="row" spacing={1} alignItems="center">
              <Terminal size={18} />
              <Typography variant="subtitle2" fontWeight={700}>Maintenance Output Log</Typography>
            </Stack>
            {busyAction && <Chip size="small" color="primary" label={`Running: ${busyAction}`} />}
          </Stack>
          {/* Theme-Aware Maintenance Output Log Panel */}
          <Box
            component="pre"
            sx={(theme) => ({
              m: 0,
              p: 2,
              borderRadius: '8px',
              border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(15, 23, 42, 0.10)'}`,
              minHeight: 140,
              maxHeight: 260,
              overflow: 'auto',
              fontFamily: 'Consolas, "Cascadia Mono", monospace',
              fontSize: 12.5,
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
              bgcolor: theme.palette.mode === 'dark' ? '#090D16' : '#EDF1F7',
              color: theme.palette.mode === 'dark' ? '#E2E8F0' : '#1E293B',
              boxShadow: theme.palette.mode === 'dark'
                ? 'inset 0 1px 4px rgba(0,0,0,0.45)'
                : 'inset 0 1px 3px rgba(15,23,42,0.06)'
            })}
          >
            {consoleLog || 'Ready. Select any system maintenance action above to inspect live output.'}
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
};
