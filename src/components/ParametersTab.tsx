import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Switch,
  Slider,
  Chip,
  Alert,
  Grid2 as Grid,
  Tabs,
  Tab
} from '@mui/material';
import {
  Gauge,
  MousePointerClick,
  Clock,
  EyeOff,
  Zap,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  ArchiveRestore,
  RefreshCw,
  Shield,
  Sliders
} from 'lucide-react';
import { SystemOverview } from '../types';
import { PrivacyAndContextPanel } from './PrivacyAndContextPanel';

interface Props {
  overview: SystemOverview | null;
  busyAction: string | null;
  onApplyMenuDelay: (ms: number) => void;
  onToggleClassicMenu: (enable: boolean) => void;
  onApplyTimeouts: (optimize: boolean) => void;
  onToggleTipsAds: (disable: boolean) => void;
  onSetPowerPlan: (guid: string) => void;
  onRefreshOverview: () => void;
  onResetAll: () => void;
  onCreateRestorePoint: () => void;
  onRelaunchAdmin: () => void;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
  onLogHistory: (title: string, details: string) => void;
}

export const ParametersTab: React.FC<Props> = ({
  overview,
  busyAction,
  onApplyMenuDelay,
  onToggleClassicMenu,
  onApplyTimeouts,
  onToggleTipsAds,
  onSetPowerPlan,
  onRefreshOverview,
  onResetAll,
  onCreateRestorePoint,
  onRelaunchAdmin,
  onNotify,
  onLogHistory
}) => {
  const [subTab, setSubTab] = useState(0);
  const [delayVal, setDelayVal] = useState<number>(overview?.tweaks.menuShowDelay ?? 0);

  useEffect(() => {
    if (overview) setDelayVal(overview.tweaks.menuShowDelay);
  }, [overview?.tweaks.menuShowDelay]);

  const tweaks = overview?.tweaks;

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ px: 2.5, py: 1.25 }}>
          <Tabs value={subTab} onChange={(_e, v) => setSubTab(v)}>
            <Tab icon={<Sliders size={15} />} iconPosition="start" label="Responsiveness & Power" />
            <Tab icon={<Shield size={15} />} iconPosition="start" label="Privacy & Telemetry Shield" />
            <Tab icon={<MousePointerClick size={15} />} iconPosition="start" label="Context Menu Manager" />
          </Tabs>
        </CardContent>
      </Card>

      {subTab === 1 && (
        <PrivacyAndContextPanel
          mode="privacy"
          isAdmin={Boolean(overview?.isAdmin)}
          onRelaunchAdmin={onRelaunchAdmin}
          onNotify={onNotify}
          onLogHistory={onLogHistory}
        />
      )}

      {subTab === 2 && (
        <PrivacyAndContextPanel
          mode="contextMenu"
          isAdmin={Boolean(overview?.isAdmin)}
          onRelaunchAdmin={onRelaunchAdmin}
          onNotify={onNotify}
          onLogHistory={onLogHistory}
        />
      )}

      {subTab === 0 && (
        <>
      {/* Smooth Animation Guarantee Banner */}
      <Alert
        severity="success"
        icon={<ShieldCheck size={20} />}
        sx={{ borderRadius: 3 }}
        action={
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<ArchiveRestore size={14} />}
              disabled={busyAction !== null}
              onClick={onCreateRestorePoint}
            >
              Restore Point
            </Button>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              startIcon={<RotateCcw size={14} />}
              disabled={busyAction !== null}
              onClick={onResetAll}
            >
              Reset Defaults
            </Button>
          </Stack>
        }
      >
        <Typography variant="body2" fontWeight={600}>
          Smooth Windows Animations Guard Active (VisualFXSetting: {tweaks?.visualFxSetting ?? 3})
        </Typography>
        <Typography variant="caption">
          PulseTune tunes responsiveness and menu latency without ever disabling Windows smooth animations, transparency, or font smoothing.
        </Typography>
      </Alert>

      {/* Right-Click MenuShowDelay Card */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box sx={{ color: 'primary.main', display: 'flex' }}>
                <Gauge size={22} />
              </Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>
                  Right-Click & Submenu Show Delay (MenuShowDelay)
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Windows defaults to 400 ms. Setting to 0 ms applies instantaneously via Win32 SPI_SETMENUSHOWDELAY without rebooting.
                </Typography>
              </Box>
            </Stack>
            <Chip
              label={`Current: ${tweaks?.menuShowDelay ?? '--'} ms`}
              color={(tweaks?.menuShowDelay ?? 400) === 0 ? 'success' : 'warning'}
            />
          </Stack>

          <Box sx={{ px: 2.5, pt: 1.5, pb: 0.5 }}>
            <Slider
              value={delayVal}
              min={0}
              max={400}
              step={10}
              valueLabelDisplay="auto"
              valueLabelFormat={(v) => `${v} ms`}
              marks={[
                { value: 0, label: '0 ms (Instant)' },
                { value: 50, label: '50 ms' },
                { value: 200, label: '200 ms' },
                { value: 400, label: '400 ms (Default)' }
              ]}
              onChange={(_e, v) => setDelayVal(v as number)}
              sx={{
                '& .MuiSlider-markLabel[data-index="0"]': {
                  transform: 'translateX(0%)'
                },
                '& .MuiSlider-markLabel[data-index="3"]': {
                  transform: 'translateX(-100%)'
                }
              }}
            />
          </Box>

          <Stack direction="row" spacing={1.25} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
            <Button
              variant="contained"
              size="small"
              disabled={busyAction !== null}
              onClick={() => onApplyMenuDelay(delayVal)}
            >
              Apply {delayVal} ms Live
            </Button>
            <Button
              variant="outlined"
              size="small"
              disabled={busyAction !== null}
              onClick={() => {
                setDelayVal(0);
                onApplyMenuDelay(0);
              }}
            >
              Instant (0 ms)
            </Button>
            <Button
              variant="text"
              size="small"
              disabled={busyAction !== null}
              onClick={() => {
                setDelayVal(400);
                onApplyMenuDelay(400);
              }}
            >
              Restore Default (400 ms)
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* Individual Toggle Tweaks */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <MousePointerClick size={20} />
                <Switch
                  checked={Boolean(tweaks?.classicContextMenu)}
                  disabled={busyAction !== null}
                  onChange={(e) => onToggleClassicMenu(e.target.checked)}
                />
              </Stack>
              <Typography variant="subtitle1" fontWeight={700}>
                Classic Right-Click Menu
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, flexGrow: 1 }}>
                Replaces the heavier Windows 11 XAML context menu with the instant Win32 classic menu. Restarts Explorer automatically.
              </Typography>
              <Chip
                size="small"
                sx={{ mt: 1.5, alignSelf: 'flex-start' }}
                color={tweaks?.classicContextMenu ? 'success' : 'default'}
                label={tweaks?.classicContextMenu ? 'Classic Instant Active' : 'Windows 11 Modern'}
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <Clock size={20} />
                <Switch
                  checked={Boolean(tweaks?.timeoutsOptimized)}
                  disabled={busyAction !== null}
                  onChange={(e) => onApplyTimeouts(e.target.checked)}
                />
              </Stack>
              <Typography variant="subtitle1" fontWeight={700}>
                Fast App Hang & Shutdown Timeouts
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, flexGrow: 1 }}>
                Tunes HungAppTimeout to 2000 ms, WaitToKillAppTimeout to 3000 ms, and LowLevelHooksTimeout to 2000 ms for snappier responsiveness.
              </Typography>
              <Chip
                size="small"
                sx={{ mt: 1.5, alignSelf: 'flex-start' }}
                color={tweaks?.timeoutsOptimized ? 'success' : 'default'}
                label={
                  tweaks?.timeoutsOptimized
                    ? `Optimized (${tweaks.hungAppTimeout} / ${tweaks.waitToKillAppTimeout} ms)`
                    : 'Windows Default'
                }
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                <EyeOff size={20} />
                <Switch
                  checked={Boolean(tweaks?.tipsDisabled)}
                  disabled={busyAction !== null}
                  onChange={(e) => onToggleTipsAds(e.target.checked)}
                />
              </Stack>
              <Typography variant="subtitle1" fontWeight={700}>
                Disable Windows Tips & Explorer Ads
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, flexGrow: 1 }}>
                Turns off background ContentDeliveryManager suggestions and File Explorer sync-provider notifications to reduce shell overhead.
              </Typography>
              <Chip
                size="small"
                sx={{ mt: 1.5, alignSelf: 'flex-start' }}
                color={tweaks?.tipsDisabled ? 'success' : 'default'}
                label={tweaks?.tipsDisabled ? 'Ads & Suggestions Disabled' : 'Windows Default'}
              />
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Power Plan Quick Switcher */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', sm: 'center' }}
            spacing={1.5}
            sx={{ mb: 2 }}
          >
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Box sx={{ color: 'primary.main', display: 'flex' }}>
                <Zap size={20} />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography variant="subtitle1" fontWeight={700}>
                    Power Plan Quick Switcher
                  </Typography>
                  {overview?.powerPlan.activeName && (
                    <Chip
                      size="small"
                      color="success"
                      label={`Active: ${overview.powerPlan.activeName}`}
                      sx={{ height: 22 }}
                    />
                  )}
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  Switch between installed Windows & AMD/Intel power profiles in one click
                </Typography>
              </Box>
            </Stack>
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshCw size={14} />}
              onClick={onRefreshOverview}
              disabled={busyAction !== null}
            >
              Refresh Plans
            </Button>
          </Stack>

          {(overview?.powerPlan.plans || []).length === 0 ? (
            <Alert severity="info" sx={{ borderRadius: 2.5 }}>
              Loading Windows power plans... Click &ldquo;Refresh Plans&rdquo; if no profiles appear.
            </Alert>
          ) : (
            <Grid container spacing={1.5}>
              {(overview?.powerPlan.plans || []).map((plan) => (
                <Grid key={plan.guid} size={{ xs: 12, sm: 6, md: 4 }}>
                  <Button
                    fullWidth
                    variant={plan.active ? 'contained' : 'outlined'}
                    color={plan.active ? 'primary' : 'inherit'}
                    onClick={() => onSetPowerPlan(plan.guid)}
                    disabled={busyAction !== null || plan.active}
                    startIcon={plan.active ? <CheckCircle2 size={16} /> : <Zap size={16} />}
                    sx={(theme) => ({
                      justifyContent: 'space-between',
                      py: 1.35,
                      px: 2,
                      borderColor: plan.active ? 'primary.main' : theme.palette.divider,
                      '&.Mui-disabled': plan.active
                        ? {
                            bgcolor: 'primary.main',
                            color: '#fff',
                            opacity: 0.92
                          }
                        : undefined
                    })}
                  >
                    <Typography variant="body2" fontWeight={600} noWrap sx={{ textAlign: 'left', flex: 1 }}>
                      {plan.name}
                    </Typography>
                    <Chip
                      size="small"
                      label={plan.active ? 'Active' : 'Switch'}
                      sx={{
                        ml: 1,
                        height: 20,
                        fontSize: 11,
                        bgcolor: plan.active ? 'rgba(255,255,255,0.22)' : 'action.hover',
                        color: plan.active ? '#fff' : 'text.secondary'
                      }}
                    />
                  </Button>
                </Grid>
              ))}
            </Grid>
          )}
        </CardContent>
      </Card>
        </>
      )}
    </Stack>
  );
};
