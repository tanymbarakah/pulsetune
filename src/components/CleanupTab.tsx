import React, { useMemo, useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Checkbox,
  Chip,
  Switch,
  FormControlLabel,
  Select,
  MenuItem,
  Divider,
  Alert,
  Tabs,
  Tab
} from '@mui/material';
import {
  Trash2,
  RefreshCw,
  Globe,
  HardDrive,
  Code2,
  Timer,
  CheckCircle2,
  ShieldCheck,
  Flame,
  CalendarClock,
  FolderOpen,
  FileSearch
} from 'lucide-react';
import { CleanupScanResult, DriveInfo, LargeJunkFile } from '../types';
import { StorageToolsPanel } from './StorageToolsPanel';
import { LargeFilesTab } from './LargeFilesTab';

interface Props {
  scan: CleanupScanResult | null;
  scanning: boolean;
  busyAction: string | null;
  autoBrowserClean: boolean;
  autoBrowserIntervalMin: number;
  lastAutoBrowserClean: string | null;
  scheduledMaint: 'off' | 'daily' | 'weekly';
  lastScheduledMaint: string | null;
  drives: DriveInfo[];
  largeFiles: LargeJunkFile[];
  scanningLarge: boolean;
  onChangeScheduledMaint: (mode: 'off' | 'daily' | 'weekly') => void;
  onToggleAutoBrowserClean: (enabled: boolean) => void;
  onChangeAutoBrowserInterval: (minutes: number) => void;
  onScan: () => void;
  onCleanIds: (ids: string[], label: string) => void;
  onOpenHardCleanup: () => void;
  onScanLarge: (drives: string[], minSizeMB: number) => void;
  onDeleteLarge: (paths: string[]) => void;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
  onLogHistory: (title: string, details: string, freedMB?: number) => void;
  onRefreshOverview: () => void;
}

function formatMB(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(2)} MB`;
}

export const CleanupTab: React.FC<Props> = ({
  scan,
  scanning,
  busyAction,
  autoBrowserClean,
  autoBrowserIntervalMin,
  lastAutoBrowserClean,
  scheduledMaint,
  lastScheduledMaint,
  drives,
  largeFiles,
  scanningLarge,
  onChangeScheduledMaint,
  onToggleAutoBrowserClean,
  onChangeAutoBrowserInterval,
  onScan,
  onCleanIds,
  onOpenHardCleanup,
  onScanLarge,
  onDeleteLarge,
  onNotify,
  onLogHistory,
  onRefreshOverview
}) => {
  const [subTab, setSubTab] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (scan && selectedIds.length === 0) {
      setSelectedIds(scan.items.filter((i) => i.defaultSelected).map((i) => i.id));
    }
  }, [scan]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectedMB = useMemo(() => {
    if (!scan) return 0;
    return scan.items.filter((i) => selectedIds.includes(i.id)).reduce((s, i) => s + i.sizeMB, 0);
  }, [scan, selectedIds]);

  const browserItems = useMemo(
    () => (scan ? scan.items.filter((i) => i.category === 'Browsers') : []),
    [scan]
  );
  const browserTotalMB = useMemo(
    () => browserItems.reduce((s, i) => s + i.sizeMB, 0),
    [browserItems]
  );

  const categories: { key: 'Browsers' | 'System' | 'Developer'; title: string; icon: React.ReactNode; subtitle: string }[] = [
    {
      key: 'Browsers',
      title: 'Internet Browsing Data (C: Drive)',
      icon: <Globe size={18} />,
      subtitle: 'All browser caches stored on C: drive — bookmarks, saved passwords & logins are 100% preserved'
    },
    {
      key: 'System',
      title: 'Windows & Drive Temporary Junk',
      icon: <HardDrive size={18} />,
      subtitle: 'Temporary files, thumbnails, shader caches, error logs & Recycle Bin across all drives'
    },
    {
      key: 'Developer',
      title: 'Developer & App Caches',
      icon: <Code2 size={18} />,
      subtitle: 'IDE logs, package caches, leftover updaters & optional Gradle cache'
    }
  ];

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ px: 2.5, py: 1.25 }}>
          <Tabs value={subTab} onChange={(_e, v) => setSubTab(v)}>
            <Tab icon={<Trash2 size={15} />} iconPosition="start" label="System & Browsers" />
            <Tab icon={<FolderOpen size={15} />} iconPosition="start" label="Disk Analyzer, Duplicates & Empty" />
            <Tab icon={<FileSearch size={15} />} iconPosition="start" label="Large Junk Finder" />
          </Tabs>
        </CardContent>
      </Card>

      {subTab === 1 && (
        <StorageToolsPanel
          drives={drives}
          busyAction={busyAction}
          onNotify={onNotify}
          onLogHistory={onLogHistory}
          onRefreshOverview={onRefreshOverview}
        />
      )}

      {subTab === 2 && (
        <LargeFilesTab
          drives={drives}
          files={largeFiles}
          scanning={scanningLarge}
          busyAction={busyAction}
          onScan={onScanLarge}
          onDeletePaths={onDeleteLarge}
        />
      )}

      {subTab === 0 && (
        <>
      {/* Top Action Bar */}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
          >
            <Box>
              <Typography variant="h6">Modular Permanent Cleanup</Typography>
              <Typography variant="body2" color="text.secondary">
                Clean every category individually or run a batch permanent cleanup. Personal files are never touched.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
              <Button
                variant="outlined"
                startIcon={<RefreshCw size={16} />}
                onClick={onScan}
                disabled={scanning || busyAction !== null}
              >
                {scanning ? 'Scanning...' : 'Rescan All'}
              </Button>
              <Button
                variant="contained"
                color="primary"
                startIcon={<Trash2 size={16} />}
                disabled={busyAction !== null || selectedIds.length === 0}
                onClick={() => onCleanIds(selectedIds, `Selected Cleanup (${selectedIds.length} items)`)}
              >
                Clean Selected ({formatMB(selectedMB)})
              </Button>
              <Button
                variant="contained"
                color="error"
                startIcon={<Flame size={16} />}
                disabled={busyAction !== null}
                onClick={onOpenHardCleanup}
              >
                Hard Cleanup
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Dedicated Automatic + Manual Internet Browsing Data Cleaner Card */}
      <Card
        sx={(theme) => ({
          borderColor: autoBrowserClean ? 'primary.main' : theme.palette.divider,
          background:
            theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, rgba(56,189,248,0.09) 0%, rgba(17,27,46,0.95) 100%)'
              : 'linear-gradient(135deg, rgba(2,132,199,0.06) 0%, rgba(255,255,255,1) 100%)'
        })}
      >
        <CardContent sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
          >
            <Stack direction="row" spacing={1.75} alignItems="center">
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 3,
                  bgcolor: 'primary.main',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
              >
                <Globe size={22} />
              </Box>
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="subtitle1" fontWeight={700}>
                    Internet Browsing Data Cleaner (C: Drive)
                  </Typography>
                  <Chip
                    size="small"
                    color={autoBrowserClean ? 'success' : 'default'}
                    icon={autoBrowserClean ? <CheckCircle2 size={13} /> : <Timer size={13} />}
                    label={autoBrowserClean ? `Auto Mode: Every ${autoBrowserIntervalMin}m` : 'Manual Mode'}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" display="block">
                  Automatically or manually cleans Firefox, Edge, Brave, Opera, Chrome & Windows INetCache stored on C: drive ({formatMB(browserTotalMB)} detected).
                  {lastAutoBrowserClean ? ` Last auto-clean: ${new Date(lastAutoBrowserClean).toLocaleTimeString()}` : ''}
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
              <FormControlLabel
                control={
                  <Switch
                    checked={autoBrowserClean}
                    onChange={(e) => onToggleAutoBrowserClean(e.target.checked)}
                    color="primary"
                  />
                }
                label={<Typography variant="body2" fontWeight={600}>Auto Clean</Typography>}
              />
              <Select
                size="small"
                value={autoBrowserIntervalMin}
                onChange={(e) => onChangeAutoBrowserInterval(Number(e.target.value))}
                disabled={!autoBrowserClean}
                sx={{ minWidth: 115, borderRadius: 2.5 }}
              >
                <MenuItem value={15}>Every 15m</MenuItem>
                <MenuItem value={30}>Every 30m</MenuItem>
                <MenuItem value={60}>Every 1 hr</MenuItem>
                <MenuItem value={180}>Every 3 hrs</MenuItem>
              </Select>
              <Button
                variant="contained"
                size="small"
                startIcon={<Trash2 size={15} />}
                disabled={busyAction !== null}
                onClick={() =>
                  onCleanIds(
                    [...browserItems.map((b) => b.id), 'wer_crash'],
                    'Manual Internet Browsing Data Cleanup'
                  )
                }
              >
                Clean Browsing Data Now
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Scheduled Auto-Maintenance Card */}
      <Card>
        <CardContent sx={{ p: 2.25 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box sx={{ color: 'primary.main', display: 'flex' }}><CalendarClock size={20} /></Box>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Scheduled Auto-Maintenance</Typography>
                <Typography variant="caption" color="text.secondary">
                  Automatically runs Safe System & Browser Cleanup on schedule.
                  {lastScheduledMaint ? ` Last run: ${new Date(lastScheduledMaint).toLocaleDateString()}` : ''}
                </Typography>
              </Box>
            </Stack>
            <Select
              size="small"
              value={scheduledMaint}
              onChange={(e) => onChangeScheduledMaint(e.target.value as 'off' | 'daily' | 'weekly')}
              sx={{ minWidth: 165, borderRadius: 2.5 }}
            >
              <MenuItem value="off">Schedule: Off</MenuItem>
              <MenuItem value="daily">Run Daily</MenuItem>
              <MenuItem value="weekly">Run Weekly</MenuItem>
            </Select>
          </Stack>
        </CardContent>
      </Card>

      <Alert severity="info" icon={<ShieldCheck size={18} />} sx={{ borderRadius: 3 }}>
        All cleanups delete files permanently (bypassing Recycle Bin). Bookmarks, saved passwords, active logins, and personal documents are strictly untouched. Close open browsers for maximum cache recovery.
      </Alert>

      {/* Individual Modular Categories */}
      {categories.map((cat) => {
        const list = (scan?.items || []).filter((i) => i.category === cat.key);
        const catTotal = list.reduce((s, i) => s + i.sizeMB, 0);
        return (
          <Card key={cat.key}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Box sx={{ color: 'primary.main', display: 'flex' }}>{cat.icon}</Box>
                  <Box>
                    <Typography variant="subtitle1" fontWeight={700}>
                      {cat.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {cat.subtitle}
                    </Typography>
                  </Box>
                </Stack>
                <Chip label={formatMB(catTotal)} size="small" color={catTotal > 50 ? 'warning' : 'default'} />
              </Stack>

              <Divider sx={{ mb: 1 }} />

              <Stack divider={<Divider flexItem />}>
                {list.map((item) => {
                  const checked = selectedIds.includes(item.id);
                  const isRunning = busyAction === item.id;
                  return (
                    <Stack
                      key={item.id}
                      direction={{ xs: 'column', sm: 'row' }}
                      justifyContent="space-between"
                      alignItems={{ xs: 'flex-start', sm: 'center' }}
                      spacing={1}
                      sx={{ py: 1.25 }}
                    >
                      <Stack direction="row" spacing={1} alignItems="flex-start">
                        <Checkbox
                          checked={checked}
                          onChange={() => toggleId(item.id)}
                          size="small"
                          sx={{ mt: -0.25 }}
                        />
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography variant="body2" fontWeight={600}>
                              {item.name}
                            </Typography>
                            {item.fileCount > 0 && (
                              <Typography variant="caption" color="text.secondary">
                                ({item.fileCount.toLocaleString()} files)
                              </Typography>
                            )}
                          </Stack>
                          <Typography variant="caption" color="text.secondary" display="block">
                            {item.description}
                          </Typography>
                          {item.note && (
                            <Typography variant="caption" color="warning.main" display="block">
                              Note: {item.note}
                            </Typography>
                          )}
                        </Box>
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center" sx={{ pl: { xs: 4.5, sm: 0 } }} flexWrap="wrap" useFlexGap>
                        {item.browserOpen && (
                          <Chip size="small" color="warning" variant="outlined" label="Browser Open" sx={{ height: 22 }} />
                        )}
                        {item.lockedMB >= 1 && (
                          <Chip size="small" variant="outlined" label={`${formatMB(item.lockedMB)} locked`} sx={{ height: 22 }} />
                        )}
                        <Chip
                          size="small"
                          label={formatMB(item.sizeMB)}
                          variant="outlined"
                          color={item.sizeMB >= 50 ? 'warning' : item.sizeMB > 0 ? 'primary' : 'default'}
                        />
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<Trash2 size={14} />}
                          disabled={busyAction !== null}
                          onClick={() => onCleanIds([item.id], item.name)}
                        >
                          {isRunning ? 'Cleaning...' : 'Clean'}
                        </Button>
                      </Stack>
                    </Stack>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        );
      })}
        </>
      )}
    </Stack>
  );
};
