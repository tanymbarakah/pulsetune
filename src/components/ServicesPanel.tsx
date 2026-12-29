import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  Divider,
  Alert,
  Select,
  MenuItem
} from '@mui/material';
import { Wrench, RefreshCw, Shield, User } from 'lucide-react';
import { CuratedService } from '../types';

interface Props {
  isAdmin: boolean;
  onRelaunchAdmin: () => void;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
  onLogHistory: (title: string, details: string) => void;
}

export const ServicesPanel: React.FC<Props> = ({
  isAdmin,
  onRelaunchAdmin,
  onNotify,
  onLogHistory
}) => {
  const [services, setServices] = useState<CuratedService[]>([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setBusy(true);
    try {
      const res = await window.pulseApi.listCuratedServices();
      setServices(res.services);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changeMode = async (svc: CuratedService, mode: 'Disabled' | 'Manual' | 'Automatic') => {
    setBusy(true);
    try {
      const res = await window.pulseApi.setServiceMode(svc.name, mode);
      if (res.ok) {
        onLogHistory(`Service Updated: ${svc.name}`, `Startup type set to ${mode}.`);
        onNotify(res.message, 'success');
        await load();
      } else {
        onNotify(res.message, 'warning');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack spacing={2}>
      {!isAdmin && (
        <Alert
          severity="warning"
          icon={<User size={18} />}
          sx={{ borderRadius: 2.5 }}
          action={<Button size="small" variant="outlined" color="inherit" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>Run as Admin</Button>}
        >
          Changing Windows Service startup modes requires Administrator privileges. Only safe, curated non-critical services are listed here.
        </Alert>
      )}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Wrench size={20} />
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Safe Windows Services Optimizer</Typography>
                <Typography variant="caption" color="text.secondary">
                  Curated non-critical background services with safe startup recommendations & instant rollback
                </Typography>
              </Box>
            </Stack>
            <Button size="small" variant="outlined" startIcon={<RefreshCw size={14} />} onClick={load} disabled={busy}>
              Refresh
            </Button>
          </Stack>
          <Divider sx={{ mb: 1 }} />
          <Stack divider={<Divider flexItem />}>
            {services.map((s) => (
              <Stack
                key={s.name}
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                spacing={1.25}
                sx={{ py: 1.35 }}
              >
                <Box>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Typography variant="body2" fontWeight={700}>{s.displayName}</Typography>
                    <Chip size="small" label={s.name} variant="outlined" sx={{ height: 20, fontSize: 10.5 }} />
                    <Chip size="small" color={s.state === 'Running' ? 'primary' : 'default'} label={s.state} sx={{ height: 20, fontSize: 10.5 }} />
                    <Chip size="small" color="success" variant="outlined" label={`Rec: ${s.safeMode}`} sx={{ height: 20, fontSize: 10.5 }} />
                  </Stack>
                  <Typography variant="caption" color="text.secondary">{s.desc}</Typography>
                </Box>
                <Select
                  size="small"
                  value={s.startMode === 'Auto' ? 'Automatic' : s.startMode}
                  disabled={busy || !isAdmin}
                  onChange={(e) => changeMode(s, e.target.value as 'Disabled' | 'Manual' | 'Automatic')}
                  sx={{ minWidth: 125, borderRadius: 2.5 }}
                >
                  <MenuItem value="Disabled">Disabled</MenuItem>
                  <MenuItem value="Manual">Manual</MenuItem>
                  <MenuItem value="Automatic">Automatic</MenuItem>
                </Select>
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
};
