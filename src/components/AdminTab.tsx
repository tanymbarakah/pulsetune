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
  Lock,
  Wifi,
  DownloadCloud,
  HardDrive,
  Wrench,
  BookmarkCheck,
  Terminal
} from 'lucide-react';
import { DriveInfo } from '../types';

interface Props {
  isAdmin: boolean;
  drives: DriveInfo[];
  busyAction: string | null;
  consoleLog: string;
  onRelaunchAdmin: () => void;
  onRunAdminAction: (action: string, label: string, payload?: Record<string, unknown>) => void;
}

export const AdminTab: React.FC<Props> = ({
  isAdmin,
  drives,
  busyAction,
  consoleLog,
  onRelaunchAdmin,
  onRunAdminAction
}) => {
  return (
    <Stack spacing={2.5}>
      <Alert
        severity={isAdmin ? 'success' : 'warning'}
        icon={isAdmin ? <Shield size={20} /> : <Lock size={20} />}
        sx={{ borderRadius: 3 }}
        action={
          !isAdmin ? (
            <Button variant="contained" color="warning" size="small" startIcon={<Lock size={14} />} onClick={onRelaunchAdmin}>
              Restart as Administrator (UAC)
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
                <BookmarkCheck size={20} />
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
          <Box
            component="pre"
            sx={(theme) => ({
              m: 0,
              p: 2,
              borderRadius: '8px',
              border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(148, 163, 184, 0.18)' : 'rgba(15, 23, 42, 0.15)'}`,
              minHeight: 140,
              maxHeight: 260,
              overflow: 'auto',
              fontFamily: 'Consolas, "Cascadia Mono", monospace',
              fontSize: 12.5,
              lineHeight: 1.55,
              whiteSpace: 'pre-wrap',
              bgcolor: theme.palette.mode === 'dark' ? '#070b14' : '#0f172a',
              color: '#e2e8f0'
            })}
          >
            {consoleLog || 'Ready. Select any system maintenance action above to inspect live output.'}
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
};
