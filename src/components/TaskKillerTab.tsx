import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Switch,
  FormControlLabel,
  Select,
  MenuItem,
  Chip,
  TextField,
  Divider,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  Tab
} from '@mui/material';
import {
  Zap,
  RefreshCw,
  ShieldCheck,
  XCircle,
  Plus,
  Shield,
  ShieldAlert,
  Wrench
} from 'lucide-react';
import { TaskScanResult } from '../types';
import { ServicesPanel } from './ServicesPanel';

interface Props {
  taskData: TaskScanResult | null;
  isAdmin: boolean;
  busyAction: string | null;
  autoGuard: boolean;
  autoGuardIntervalSec: number;
  autoKilledTotal: number;
  whitelist: string[];
  customTargets: string[];
  onToggleAutoGuard: (enabled: boolean) => void;
  onChangeInterval: (sec: number) => void;
  onScan: () => void;
  onKillPids: (pids: number[], label: string) => void;
  onAddWhitelist: (name: string) => void;
  onRemoveWhitelist: (name: string) => void;
  onAddCustomTarget: (name: string) => void;
  onRemoveCustomTarget: (name: string) => void;
  onRelaunchAdmin: () => void;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
  onLogHistory: (title: string, details: string) => void;
}

export const TaskKillerTab: React.FC<Props> = ({
  taskData,
  isAdmin,
  busyAction,
  autoGuard,
  autoGuardIntervalSec,
  autoKilledTotal,
  whitelist,
  customTargets,
  onToggleAutoGuard,
  onChangeInterval,
  onScan,
  onKillPids,
  onAddWhitelist,
  onRemoveWhitelist,
  onAddCustomTarget,
  onRemoveCustomTarget,
  onRelaunchAdmin,
  onNotify,
  onLogHistory
}) => {
  const [subTab, setSubTab] = useState(0);
  const [newTarget, setNewTarget] = useState('');
  const [newWhite, setNewWhite] = useState('');

  const unnecessary = taskData?.unnecessary || [];
  const totalUnnecessaryMB = unnecessary.reduce((s, p) => s + p.ramMB, 0);

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ px: 2.5, py: 1.25 }}>
          <Tabs value={subTab} onChange={(_e, v) => setSubTab(v)}>
            <Tab icon={<Zap size={15} />} iconPosition="start" label="Auto Task Killer" />
            <Tab icon={<Wrench size={15} />} iconPosition="start" label="Windows Services Optimizer" />
          </Tabs>
        </CardContent>
      </Card>

      {subTab === 1 && (
        <ServicesPanel
          isAdmin={isAdmin}
          onRelaunchAdmin={onRelaunchAdmin}
          onNotify={onNotify}
          onLogHistory={onLogHistory}
        />
      )}

      {subTab === 0 && (
        <>
      {/* Auto-Guard Controller Card */}
      <Card
        sx={(theme) => ({
          borderColor: autoGuard ? 'secondary.main' : theme.palette.divider
        })}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 3,
                  bgcolor: autoGuard ? 'secondary.main' : 'action.selected',
                  color: autoGuard ? '#fff' : 'text.primary',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Zap size={22} />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="h6">Automatic Task Killer</Typography>
                  <Chip
                    size="small"
                    color={autoGuard ? 'success' : 'default'}
                    label={autoGuard ? `Auto-Guard ON (${autoGuardIntervalSec}s)` : 'Manual Mode'}
                  />
                  {autoKilledTotal > 0 && (
                    <Chip size="small" variant="outlined" label={`${autoKilledTotal} Auto-Killed`} />
                  )}
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  Automatically terminates idle updaters, telemetry helpers, and unnecessary background tasks while strictly protecting Windows core processes.
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
              <FormControlLabel
                control={
                  <Switch
                    checked={autoGuard}
                    onChange={(e) => onToggleAutoGuard(e.target.checked)}
                    color="secondary"
                  />
                }
                label={<Typography variant="body2" fontWeight={600}>Auto-Guard</Typography>}
              />
              <Select
                size="small"
                value={autoGuardIntervalSec}
                onChange={(e) => onChangeInterval(Number(e.target.value))}
                disabled={!autoGuard}
                sx={{ minWidth: 110, borderRadius: 2.5 }}
              >
                <MenuItem value={30}>Every 30s</MenuItem>
                <MenuItem value={60}>Every 60s</MenuItem>
                <MenuItem value={300}>Every 5m</MenuItem>
              </Select>
              <Button
                variant="outlined"
                size="small"
                startIcon={<RefreshCw size={15} />}
                onClick={onScan}
                disabled={busyAction !== null}
              >
                Scan
              </Button>
              <Button
                variant="contained"
                color="error"
                size="small"
                startIcon={<XCircle size={15} />}
                disabled={busyAction !== null || unnecessary.length === 0}
                onClick={() =>
                  onKillPids(
                    unnecessary.map((p) => p.pid),
                    `Kill All Unnecessary Tasks (${unnecessary.length})`
                  )
                }
              >
                Kill All ({unnecessary.length})
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Alert
        severity="info"
        icon={<ShieldCheck size={18} />}
        sx={{ borderRadius: 3 }}
        action={
          !isAdmin ? (
            <Button size="small" variant="outlined" color="inherit" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>
              Enable Admin Mode
            </Button>
          ) : undefined
        }
      >
        <strong>{taskData?.protectedCount ?? 45}+ critical Windows processes</strong> (Explorer, Defender, Audio, GPU drivers, PulseTune, Antigravity, etc.) are permanently locked against termination.
        {!isAdmin && ' Some elevated background services require Admin Mode to stop.'}
      </Alert>

      {/* Detected Unnecessary Tasks */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Detected Unnecessary Background Tasks ({unnecessary.length})
            </Typography>
            <Chip
              size="small"
              color={unnecessary.length > 0 ? 'warning' : 'success'}
              label={unnecessary.length > 0 ? `${totalUnnecessaryMB.toFixed(1)} MB RAM` : 'Clean — 0 Idle Bloat Tasks'}
            />
          </Stack>

          {unnecessary.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No unnecessary background updaters or bloat helpers are currently running.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Process</TableCell>
                    <TableCell>PID</TableCell>
                    <TableCell>RAM</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {unnecessary.map((p) => (
                    <TableRow key={p.pid} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                      <TableCell>{p.pid}</TableCell>
                      <TableCell>{p.ramMB} MB</TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {p.reason}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={1} justifyContent="flex-end">
                          <Button size="small" variant="text" onClick={() => onAddWhitelist(p.name)}>
                            Whitelist
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            disabled={busyAction !== null}
                            onClick={() => onKillPids([p.pid], `Terminated ${p.name}`)}
                          >
                            Kill
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Custom Rules & Whitelist */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
            Custom Auto-Kill Rules & Protected Whitelist
          </Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                CUSTOM AUTO-KILL TARGETS
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1, mb: 1.5 }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Process name (e.g. OneDrive)"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                />
                <Button
                  variant="outlined"
                  startIcon={<Plus size={15} />}
                  onClick={() => {
                    if (newTarget.trim()) {
                      onAddCustomTarget(newTarget.trim());
                      setNewTarget('');
                    }
                  }}
                >
                  Add
                </Button>
              </Stack>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {customTargets.length === 0 && (
                  <Typography variant="caption" color="text.secondary">
                    Using built-in safe updater/bloat ruleset ({taskData?.defaultTargets.length ?? 30} rules).
                  </Typography>
                )}
                {customTargets.map((t) => (
                  <Chip key={t} size="small" color="error" variant="outlined" label={t} onDelete={() => onRemoveCustomTarget(t)} />
                ))}
              </Stack>
            </Box>

            <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' } }} />

            <Box sx={{ flex: 1 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                USER WHITELIST (NEVER TERMINATE)
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1, mb: 1.5 }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Process name to protect"
                  value={newWhite}
                  onChange={(e) => setNewWhite(e.target.value)}
                />
                <Button
                  variant="outlined"
                  startIcon={<Plus size={15} />}
                  onClick={() => {
                    if (newWhite.trim()) {
                      onAddWhitelist(newWhite.trim());
                      setNewWhite('');
                    }
                  }}
                >
                  Protect
                </Button>
              </Stack>
              <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                {whitelist.length === 0 && (
                  <Typography variant="caption" color="text.secondary">
                    No custom whitelisted apps yet.
                  </Typography>
                )}
                {whitelist.map((w) => (
                  <Chip key={w} size="small" color="success" variant="outlined" label={w} onDelete={() => onRemoveWhitelist(w)} />
                ))}
              </Stack>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Active Non-System User Processes */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
            <ShieldAlert size={18} />
            <Typography variant="subtitle1" fontWeight={700}>
              Active User Processes (Manual Inspection)
            </Typography>
          </Stack>
          <TableContainer sx={{ maxHeight: 320 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>Process Name</TableCell>
                  <TableCell>PID</TableCell>
                  <TableCell>RAM Usage</TableCell>
                  <TableCell align="right">Controls</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(taskData?.userRunning || []).map((p) => (
                  <TableRow key={p.pid} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" fontWeight={600}>{p.name}</Typography>
                        {p.whitelisted && <Chip size="small" label="Whitelisted" color="success" sx={{ height: 20 }} />}
                        {p.isTarget && <Chip size="small" label="Auto-Kill" color="error" sx={{ height: 20 }} />}
                      </Stack>
                    </TableCell>
                    <TableCell>{p.pid}</TableCell>
                    <TableCell>{p.ramMB} MB</TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                        {!p.isTarget && !p.whitelisted && (
                          <Button size="small" variant="text" onClick={() => onAddCustomTarget(p.name)}>
                            + Auto-Kill
                          </Button>
                        )}
                        {!p.whitelisted && (
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            disabled={busyAction !== null}
                            onClick={() => onKillPids([p.pid], `Terminated ${p.name}`)}
                          >
                            Kill
                          </Button>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
        </>
      )}
    </Stack>
  );
};
