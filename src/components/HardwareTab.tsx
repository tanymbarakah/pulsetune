import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  Grid2 as Grid,
  Divider,
  LinearProgress
} from '@mui/material';
import {
  Cpu,
  Monitor,
  MemoryStick,
  HardDrive,
  BatteryCharging,
  RefreshCw,
  Server
} from 'lucide-react';
import { HardwareDetails, LiveTelemetry } from '../types';

interface Props {
  telemetry: LiveTelemetry | null;
}

export const HardwareTab: React.FC<Props> = ({ telemetry }) => {
  const [hw, setHw] = useState<HardwareDetails | null>(null);
  const [loading, setLoading] = useState(false);

  const loadHw = async () => {
    setLoading(true);
    try {
      const res = await window.pulseApi.getHardwareDetails();
      setHw(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHw();
  }, []);

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Server size={22} />
              <Box>
                <Typography variant="h6">Hardware & SSD SMART Health</Typography>
                <Typography variant="caption" color="text.secondary">
                  Detailed motherboard, processor, graphics, memory slot, storage reliability, and power diagnostics
                </Typography>
              </Box>
            </Stack>
            <Button variant="outlined" size="small" startIcon={<RefreshCw size={15} />} onClick={loadHw} disabled={loading}>
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {loading && !hw && <LinearProgress />}

      {hw && (
        <>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
                    <Cpu size={20} />
                    <Typography variant="subtitle1" fontWeight={700}>Processor & Motherboard</Typography>
                  </Stack>
                  <Stack spacing={0.85}>
                    <Typography variant="body2" fontWeight={600}>{hw.cpu.name}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {hw.cpu.cores} Cores / {hw.cpu.threads} Threads • Max Clock: {hw.cpu.maxClockMHz} MHz • Socket: {hw.cpu.socket || 'N/A'}
                    </Typography>
                    <Divider sx={{ my: 0.75 }} />
                    <Typography variant="caption" color="text.secondary">
                      <strong>Motherboard:</strong> {hw.motherboard || 'N/A'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      <strong>BIOS:</strong> {hw.biosVersion || 'N/A'}
                    </Typography>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
                    <Monitor size={20} />
                    <Typography variant="subtitle1" fontWeight={700}>Graphics (GPU) & Display</Typography>
                  </Stack>
                  <Stack spacing={1.25}>
                    {hw.gpus.map((g, idx) => (
                      <Box key={idx}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography variant="body2" fontWeight={600}>{g.name}</Typography>
                          {telemetry?.gpuTempC !== null && telemetry?.gpuTempC !== undefined && idx === 0 && (
                            <Chip size="small" color={telemetry.gpuTempC >= 78 ? 'error' : telemetry.gpuTempC >= 60 ? 'warning' : 'success'} label={`${telemetry.gpuTempC}°C`} sx={{ height: 20 }} />
                          )}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" display="block">
                          VRAM: {g.vramGB > 0 ? `${g.vramGB} GB` : 'Shared'} • Driver: {g.driverVersion}
                        </Typography>
                        {g.resolution && (
                          <Typography variant="caption" color="text.secondary">Display: {g.resolution}</Typography>
                        )}
                      </Box>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
                    <MemoryStick size={20} />
                    <Typography variant="subtitle1" fontWeight={700}>Installed RAM Modules ({hw.ramSticks.length})</Typography>
                  </Stack>
                  <Stack divider={<Divider flexItem />} spacing={1}>
                    {hw.ramSticks.map((r, i) => (
                      <Stack key={i} direction="row" justifyContent="space-between" alignItems="center" sx={{ pt: i > 0 ? 1 : 0 }}>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>{r.slot || `Slot ${i + 1}`} — {r.capacityGB} GB</Typography>
                          <Typography variant="caption" color="text.secondary">{r.manufacturer} {r.partNumber}</Typography>
                        </Box>
                        <Chip size="small" variant="outlined" label={`${r.speedMHz} MHz`} />
                      </Stack>
                    ))}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
                    <BatteryCharging size={20} />
                    <Typography variant="subtitle1" fontWeight={700}>Power & Battery Health</Typography>
                  </Stack>
                  <Typography variant="body2" fontWeight={600}>{hw.battery.name}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                    Status: {hw.battery.status} {hw.battery.present ? `• Charge: ${hw.battery.chargePercent}%` : ''}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2 }}>
                <HardDrive size={20} />
                <Typography variant="subtitle1" fontWeight={700}>Physical Storage & SMART Health</Typography>
              </Stack>
              <Grid container spacing={2}>
                {hw.disks.map((d, idx) => (
                  <Grid key={idx} size={{ xs: 12, md: 6 }}>
                    <Card sx={{ borderRadius: '14px' }}>
                      <CardContent sx={{ p: 2 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.75 }}>
                          <Typography variant="body2" fontWeight={700}>{d.model}</Typography>
                          <Chip size="small" color={d.health === 'Healthy' ? 'success' : 'warning'} label={d.health} sx={{ height: 20 }} />
                        </Stack>
                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                          <Chip size="small" variant="outlined" label={`${d.mediaType} • ${d.busType}`} sx={{ height: 20 }} />
                          <Chip size="small" variant="outlined" label={`${d.sizeGB} GB`} sx={{ height: 20 }} />
                          {d.temperatureC !== null && <Chip size="small" color="primary" variant="outlined" label={`${d.temperatureC}°C`} sx={{ height: 20 }} />}
                          {d.wearPercent !== null && <Chip size="small" variant="outlined" label={`Wear: ${d.wearPercent}%`} sx={{ height: 20 }} />}
                          {d.powerOnHours !== null && <Chip size="small" variant="outlined" label={`${d.powerOnHours.toLocaleString()} hrs`} sx={{ height: 20 }} />}
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </>
      )}
    </Stack>
  );
};
