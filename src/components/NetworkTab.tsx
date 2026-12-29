import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  TextField,
  Grid2 as Grid,
  Alert,
  Select,
  MenuItem
} from '@mui/material';
import {
  Wifi,
  ArrowDown,
  ArrowUp,
  Globe,
  Activity,
  RefreshCw,
  Wrench,
  Shield,
  User
} from 'lucide-react';
import { LiveTelemetry, NetworkAdapterItem, PingResult } from '../types';

interface Props {
  telemetry: LiveTelemetry | null;
  isAdmin: boolean;
  onRelaunchAdmin: () => void;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
  onLogHistory: (title: string, details: string) => void;
}

function fmtSpeed(kb: number): string {
  if (kb >= 1024) return `${(kb / 1024).toFixed(2)} MB/s`;
  return `${kb.toFixed(1)} KB/s`;
}

export const NetworkTab: React.FC<Props> = ({
  telemetry,
  isAdmin,
  onRelaunchAdmin,
  onNotify,
  onLogHistory
}) => {
  const [adapters, setAdapters] = useState<NetworkAdapterItem[]>([]);
  const [selectedIf, setSelectedIf] = useState<number>(0);
  const [pingHost, setPingHost] = useState('1.1.1.1');
  const [pingResult, setPingResult] = useState<PingResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [resetLog, setResetLog] = useState('');

  const loadAdapters = async () => {
    try {
      const res = await window.pulseApi.getNetworkStatus();
      setAdapters(res.adapters);
      if (res.adapters.length > 0 && selectedIf === 0) {
        setSelectedIf(res.adapters[0].ifIndex);
      }
    } catch {}
  };

  useEffect(() => {
    loadAdapters();
  }, []);

  const applyDns = async (preset: string, label: string) => {
    if (!selectedIf) return;
    setBusy(preset);
    try {
      const res = await window.pulseApi.setAdapterDns(selectedIf, preset);
      if (res.ok) {
        onLogHistory(`DNS Switched: ${label}`, `Updated DNS on active network adapter.`);
        onNotify(`${label} applied & DNS flushed!`, 'success');
        await loadAdapters();
      } else {
        onNotify(res.message || 'Administrator mode required', 'warning');
      }
    } finally {
      setBusy(null);
    }
  };

  const handlePing = async () => {
    setBusy('ping');
    try {
      const res = await window.pulseApi.runPingTest(pingHost);
      setPingResult(res);
    } catch (err: unknown) {
      onNotify(`Ping error: ${(err as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const handleResetNet = async () => {
    setBusy('reset');
    try {
      const res = await window.pulseApi.resetNetworkStack();
      setResetLog(res.output);
      if (res.ok) {
        onLogHistory('Network Stack Reset', 'Flushed DNS and reset Winsock + TCP/IP stack.');
        onNotify('Winsock & TCP/IP stack reset complete!', 'success');
      } else {
        onNotify(res.output, 'warning');
      }
    } finally {
      setBusy(null);
    }
  };

  const activeAdapter = adapters.find((a) => a.ifIndex === selectedIf) || adapters[0];

  return (
    <Stack spacing={2.5}>
      {/* Live Network Speed Cards */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">Download Speed</Typography>
                <Box sx={{ color: 'primary.main' }}><ArrowDown size={20} /></Box>
              </Stack>
              <Typography variant="h4">{fmtSpeed(telemetry?.netDownKB || 0)}</Typography>
              <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ mt: 0.5 }}>
                {telemetry?.adapterName || activeAdapter?.description || 'Monitoring active interface'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">Upload Speed</Typography>
                <Box sx={{ color: 'secondary.main' }}><ArrowUp size={20} /></Box>
              </Stack>
              <Typography variant="h4">{fmtSpeed(telemetry?.netUpKB || 0)}</Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                Link: {activeAdapter?.linkSpeed || '--'} • IP: {activeAdapter?.ip || '--'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">Current DNS Servers</Typography>
                <Box sx={{ color: 'primary.main' }}><Globe size={20} /></Box>
              </Stack>
              <Typography variant="h6" fontWeight={700} noWrap>
                {activeAdapter?.dns?.length ? activeAdapter.dns.join(', ') : 'Automatic (DHCP)'}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                Adapter: {activeAdapter?.name || '--'}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {!isAdmin && (
        <Alert
          severity="info"
          icon={<User size={18} />}
          sx={{ borderRadius: 2.5 }}
          action={
            <Button size="small" variant="outlined" color="inherit" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>
              Run as Admin
            </Button>
          }
        >
          Changing Windows DNS servers or resetting Winsock/TCP-IP requires Administrator privileges. Ping testing works in Standard mode.
        </Alert>
      )}

      {/* 1-Click DNS Switcher */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5} sx={{ mb: 2 }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Wifi size={20} />
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>One-Click DNS Switcher</Typography>
                <Typography variant="caption" color="text.secondary">
                  Switch to faster, privacy-focused, or ad-blocking DNS resolvers instantly
                </Typography>
              </Box>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              {adapters.length > 0 && (
                <Select size="small" value={selectedIf} onChange={(e) => setSelectedIf(Number(e.target.value))} sx={{ minWidth: 160, borderRadius: 2.5 }}>
                  {adapters.map((a) => (
                    <MenuItem key={a.ifIndex} value={a.ifIndex}>{a.name} ({a.ip})</MenuItem>
                  ))}
                </Select>
              )}
              <Button size="small" variant="outlined" startIcon={<RefreshCw size={14} />} onClick={loadAdapters}>
                Refresh
              </Button>
            </Stack>
          </Stack>

          <Grid container spacing={1.5}>
            {[
              { id: 'cloudflare', title: 'Cloudflare DNS', sub: '1.1.1.1 / 1.0.0.1 (Fastest)' },
              { id: 'google', title: 'Google Public DNS', sub: '8.8.8.8 / 8.8.4.4 (Reliable)' },
              { id: 'adguard', title: 'AdGuard DNS', sub: '94.140.14.14 (Ad & Tracker Block)' },
              { id: 'quad9', title: 'Quad9 Secure DNS', sub: '9.9.9.9 (Malware Blocking)' },
              { id: 'dhcp', title: 'Automatic (ISP DHCP)', sub: 'Reset to router default DNS' }
            ].map((p) => (
              <Grid key={p.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <Button
                  fullWidth
                  variant="outlined"
                  disabled={busy !== null || !selectedIf}
                  onClick={() => applyDns(p.id, p.title)}
                  sx={{ py: 1.35, flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}
                >
                  <Typography variant="body2" fontWeight={700}>{p.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{p.sub}</Typography>
                </Button>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* Ping Latency Test & Winsock Repair */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
                <Activity size={19} />
                <Typography variant="subtitle1" fontWeight={700}>Latency & Ping Test</Typography>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <TextField size="small" fullWidth value={pingHost} onChange={(e) => setPingHost(e.target.value)} placeholder="1.1.1.1 or google.com" />
                <Button variant="contained" size="small" onClick={handlePing} disabled={busy !== null}>
                  {busy === 'ping' ? 'Pinging...' : 'Ping'}
                </Button>
              </Stack>
              {pingResult && (
                pingResult.ok ? (
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Chip color="success" label={`Avg: ${pingResult.avgMs} ms`} />
                    <Chip variant="outlined" label={`Min: ${pingResult.minMs} ms`} />
                    <Chip variant="outlined" label={`Max: ${pingResult.maxMs} ms`} />
                  </Stack>
                ) : (
                  <Alert severity="warning" sx={{ borderRadius: 2 }}>{pingResult.message}</Alert>
                )
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1 }}>
                <Wrench size={19} />
                <Typography variant="subtitle1" fontWeight={700}>Network Stack Repair</Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 2 }}>
                Runs `ipconfig /flushdns`, `netsh winsock reset`, and `netsh int ip reset` to fix sluggish or broken Windows networking.
              </Typography>
              <Button variant="outlined" size="small" disabled={busy !== null} onClick={handleResetNet}>
                {busy === 'reset' ? 'Resetting...' : 'Reset Winsock & TCP/IP'}
              </Button>
              {resetLog && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, whiteSpace: 'pre-wrap' }}>
                  {resetLog}
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
};
