import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  LinearProgress,
  Checkbox,
  Select,
  MenuItem,
  Divider,
  Alert,
  Tabs,
  Tab
} from '@mui/material';
import {
  HardDrive,
  FolderOpen,
  ArrowUp,
  Copy,
  Trash2,
  FolderX,
  Link2Off,
  FileSearch,
  RefreshCw
} from 'lucide-react';
import {
  DriveInfo,
  DuplicateGroup,
  EmptyShortcutScan,
  FolderSpaceResult
} from '../types';

interface Props {
  drives: DriveInfo[];
  busyAction: string | null;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
  onLogHistory: (title: string, details: string, freedMB?: number) => void;
  onRefreshOverview: () => void;
}

function fmtSize(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

export const StorageToolsPanel: React.FC<Props> = ({
  drives,
  busyAction,
  onNotify,
  onLogHistory,
  onRefreshOverview
}) => {
  const [subTab, setSubTab] = useState(0);

  // 1. Disk Space Analyzer
  const [analyzerData, setAnalyzerData] = useState<FolderSpaceResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  // 2. Duplicate File Finder
  const [dupDrives, setDupDrives] = useState<string[]>(['D']);
  const [dupMinMB, setDupMinMB] = useState<number>(5);
  const [dupGroups, setDupGroups] = useState<DuplicateGroup[]>([]);
  const [dupWastedMB, setDupWastedMB] = useState<number>(0);
  const [dupSelected, setDupSelected] = useState<string[]>([]);
  const [scanningDups, setScanningDups] = useState(false);

  // 3. Empty Folders & Broken Shortcuts
  const [emptyDrives, setEmptyDrives] = useState<string[]>(['C', 'D']);
  const [emptyData, setEmptyData] = useState<EmptyShortcutScan | null>(null);
  const [selFolders, setSelFolders] = useState<string[]>([]);
  const [selShortcuts, setSelShortcuts] = useState<string[]>([]);
  const [scanningEmpty, setScanningEmpty] = useState(false);

  const runAnalyze = async (dirPath: string) => {
    setAnalyzing(true);
    try {
      const res = await window.pulseApi.analyzeFolderSpace(dirPath);
      setAnalyzerData(res);
    } catch (err: unknown) {
      onNotify(`Analyze error: ${(err as Error).message}`, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const runDupScan = async () => {
    setScanningDups(true);
    try {
      const res = await window.pulseApi.scanDuplicateFiles(dupDrives, dupMinMB);
      setDupGroups(res.groups);
      setDupWastedMB(res.wastedMB);
      // Pre-select ONLY non-original duplicate copies for safety
      const pre: string[] = [];
      for (const g of res.groups) {
        for (const f of g.files) {
          if (!f.isOriginal) pre.push(f.path);
        }
      }
      setDupSelected(pre);
      onNotify(`Found ${res.groups.length} duplicate group(s) (${fmtSize(res.wastedMB)} reclaimable)`, 'info');
    } catch (err: unknown) {
      onNotify(`Duplicate scan error: ${(err as Error).message}`, 'error');
    } finally {
      setScanningDups(false);
    }
  };

  const deleteSelectedDuplicates = async () => {
    if (dupSelected.length === 0) return;
    try {
      const res = await window.pulseApi.deleteSelectedFiles(dupSelected);
      onLogHistory('Duplicate Files Removed', `Deleted ${res.deletedCount} duplicate copy file(s).`, res.freedMB);
      onNotify(`Deleted ${res.deletedCount} duplicate file(s) (+${fmtSize(res.freedMB)} freed)`, 'success');
      setDupGroups((prev) =>
        prev
          .map((g) => ({ ...g, files: g.files.filter((f) => !dupSelected.includes(f.path)) }))
          .filter((g) => g.files.length >= 2)
      );
      setDupSelected([]);
      onRefreshOverview();
    } catch (err: unknown) {
      onNotify(`Delete error: ${(err as Error).message}`, 'error');
    }
  };

  const runEmptyScan = async () => {
    setScanningEmpty(true);
    try {
      const res = await window.pulseApi.scanEmptyAndShortcuts(emptyDrives);
      setEmptyData(res);
      setSelFolders(res.emptyFolders.map((f) => f.path));
      setSelShortcuts(res.brokenShortcuts.map((s) => s.path));
      onNotify(`Found ${res.emptyFolders.length} empty folder(s) & ${res.brokenShortcuts.length} broken shortcut(s)`, 'info');
    } catch (err: unknown) {
      onNotify(`Scan error: ${(err as Error).message}`, 'error');
    } finally {
      setScanningEmpty(false);
    }
  };

  const cleanEmptyAndDead = async () => {
    try {
      const res = await window.pulseApi.deleteEmptyAndShortcuts(selFolders, selShortcuts);
      onLogHistory(
        'Empty Folders & Broken Shortcuts Cleaned',
        `Removed ${res.removedFolders} empty folder(s) and ${res.removedShortcuts} broken shortcut(s).`
      );
      onNotify(`Removed ${res.removedFolders} empty folder(s) & ${res.removedShortcuts} broken shortcut(s)`, 'success');
      runEmptyScan();
    } catch (err: unknown) {
      onNotify(`Error: ${(err as Error).message}`, 'error');
    }
  };

  const toggleArr = (list: string[], val: string, setFn: (v: string[]) => void) => {
    setFn(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ px: 2.5, py: 1.5 }}>
          <Tabs value={subTab} onChange={(_e, v) => setSubTab(v)}>
            <Tab icon={<FolderOpen size={15} />} iconPosition="start" label="Disk Space Analyzer" />
            <Tab icon={<Copy size={15} />} iconPosition="start" label="Duplicate File Finder" />
            <Tab icon={<FolderX size={15} />} iconPosition="start" label="Empty Folders & Shortcuts" />
          </Tabs>
        </CardContent>
      </Card>

      {/* SUBTAB 0: VISUAL DISK SPACE ANALYZER */}
      {subTab === 0 && (
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" useFlexGap spacing={1.5} sx={{ mb: 2 }}>
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Visual Disk Space Analyzer</Typography>
                <Typography variant="caption" color="text.secondary">
                  Click any drive below to visualize folder sizes and click folders to drill down
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {drives.map((d) => (
                  <Button
                    key={d.letter}
                    size="small"
                    variant={analyzerData?.currentPath.startsWith(`${d.letter}:`) ? 'contained' : 'outlined'}
                    startIcon={<HardDrive size={14} />}
                    disabled={analyzing || busyAction !== null}
                    onClick={() => runAnalyze(`${d.letter}:\\`)}
                  >
                    {d.letter}: ({d.usedGB} GB)
                  </Button>
                ))}
              </Stack>
            </Stack>

            {analyzing && <LinearProgress sx={{ mb: 2 }} />}

            {analyzerData && (
              <>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    {analyzerData.parentPath && (
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<ArrowUp size={14} />}
                        onClick={() => runAnalyze(analyzerData.parentPath!)}
                        disabled={analyzing}
                      >
                        Up
                      </Button>
                    )}
                    <Chip size="small" label={analyzerData.currentPath} variant="outlined" />
                  </Stack>
                  <Chip size="small" color="primary" label={`Measured: ${fmtSize(analyzerData.totalMB)}`} />
                </Stack>

                <Stack spacing={1.25} sx={{ maxHeight: 420, overflowY: 'auto', pr: 0.5 }}>
                  {analyzerData.items.map((item) => {
                    const pct = analyzerData.totalMB > 0 ? Math.min(100, (item.sizeMB / analyzerData.totalMB) * 100) : 0;
                    return (
                      <Box
                        key={item.path}
                        onClick={() => item.isDir && !analyzing && runAnalyze(item.path)}
                        sx={(t) => ({
                          p: 1.25,
                          borderRadius: 2.5,
                          border: `1px solid ${t.palette.divider}`,
                          cursor: item.isDir ? 'pointer' : 'default',
                          '&:hover': item.isDir ? { borderColor: 'primary.main' } : undefined
                        })}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                            <FolderOpen size={15} />
                            <Typography variant="body2" fontWeight={600} noWrap>
                              {item.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              ({item.files.toLocaleString()} {item.isDir ? 'files' : 'file'}{item.truncated ? '+' : ''})
                            </Typography>
                          </Stack>
                          <Typography variant="caption" fontWeight={700} color="primary.main">
                            {fmtSize(item.sizeMB)} ({pct.toFixed(1)}%)
                          </Typography>
                        </Stack>
                        <LinearProgress variant="determinate" value={pct} />
                      </Box>
                    );
                  })}
                </Stack>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* SUBTAB 1: DUPLICATE FILE FINDER */}
      {subTab === 1 && (
        <Stack spacing={2}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} spacing={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>SHA-256 Duplicate File Finder</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Detects byte-identical copies across your drives while keeping the original file unchecked for safety
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1.25} alignItems="center">
                  <Select size="small" value={dupMinMB} onChange={(e) => setDupMinMB(Number(e.target.value))} sx={{ minWidth: 100, borderRadius: 2.5 }}>
                    <MenuItem value={1}>1+ MB</MenuItem>
                    <MenuItem value={5}>5+ MB</MenuItem>
                    <MenuItem value={25}>25+ MB</MenuItem>
                    <MenuItem value={100}>100+ MB</MenuItem>
                  </Select>
                  <Button variant="contained" size="small" startIcon={<FileSearch size={15} />} onClick={runDupScan} disabled={scanningDups || dupDrives.length === 0}>
                    {scanningDups ? 'Hashing...' : 'Scan Duplicates'}
                  </Button>
                </Stack>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ mt: 1.75 }} flexWrap="wrap" useFlexGap>
                {drives.map((d) => (
                  <Chip
                    key={d.letter}
                    size="small"
                    icon={<HardDrive size={13} />}
                    label={`${d.letter}:`}
                    color={dupDrives.includes(d.letter) ? 'primary' : 'default'}
                    variant={dupDrives.includes(d.letter) ? 'filled' : 'outlined'}
                    onClick={() => toggleArr(dupDrives, d.letter, setDupDrives)}
                  />
                ))}
              </Stack>
            </CardContent>
          </Card>

          {scanningDups && <LinearProgress />}

          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle2" fontWeight={700}>
                  Duplicate Groups ({dupGroups.length}) • Reclaimable: {fmtSize(dupWastedMB)}
                </Typography>
                <Button
                  size="small"
                  variant="contained"
                  color="error"
                  startIcon={<Trash2 size={14} />}
                  disabled={dupSelected.length === 0}
                  onClick={deleteSelectedDuplicates}
                >
                  Delete Selected ({dupSelected.length})
                </Button>
              </Stack>

              {dupGroups.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  Select drives above and click &ldquo;Scan Duplicates&rdquo; to find identical duplicate files.
                </Typography>
              ) : (
                <Stack spacing={1.5} sx={{ maxHeight: 380, overflowY: 'auto' }}>
                  {dupGroups.map((g) => (
                    <Box key={g.hash} sx={(t) => ({ p: 1.5, borderRadius: 2.5, border: `1px solid ${t.palette.divider}` })}>
                      <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75 }}>
                        <Chip size="small" label={`SHA-256: ${g.hash}...`} variant="outlined" sx={{ height: 20, fontSize: 11 }} />
                        <Chip size="small" color="warning" label={`${fmtSize(g.sizeMB)} each × ${g.files.length}`} sx={{ height: 20 }} />
                      </Stack>
                      {g.files.map((f) => (
                        <Stack key={f.path} direction="row" alignItems="center" spacing={1}>
                          <Checkbox
                            size="small"
                            checked={dupSelected.includes(f.path)}
                            onChange={() => toggleArr(dupSelected, f.path, setDupSelected)}
                          />
                          {f.isOriginal && <Chip size="small" color="success" label="Keep" sx={{ height: 18, fontSize: 10 }} />}
                          <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{f.path}</Typography>
                        </Stack>
                      ))}
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* SUBTAB 2: EMPTY FOLDERS & BROKEN SHORTCUTS */}
      {subTab === 2 && (
        <Stack spacing={2}>
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700}>Empty Folders & Broken Shortcuts Cleaner</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Locates empty non-system directories and dead Desktop / Start Menu shortcuts (.lnk)
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button variant="outlined" size="small" startIcon={<RefreshCw size={14} />} onClick={runEmptyScan} disabled={scanningEmpty}>
                    {scanningEmpty ? 'Scanning...' : 'Scan Now'}
                  </Button>
                  <Button
                    variant="contained"
                    color="error"
                    size="small"
                    startIcon={<Trash2 size={14} />}
                    disabled={selFolders.length === 0 && selShortcuts.length === 0}
                    onClick={cleanEmptyAndDead}
                  >
                    Clean ({selFolders.length + selShortcuts.length})
                  </Button>
                </Stack>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ mt: 1.5 }} flexWrap="wrap" useFlexGap>
                {drives.map((d) => (
                  <Chip
                    key={d.letter}
                    size="small"
                    icon={<HardDrive size={13} />}
                    label={`${d.letter}:`}
                    color={emptyDrives.includes(d.letter) ? 'primary' : 'default'}
                    variant={emptyDrives.includes(d.letter) ? 'filled' : 'outlined'}
                    onClick={() => toggleArr(emptyDrives, d.letter, setEmptyDrives)}
                  />
                ))}
              </Stack>
            </CardContent>
          </Card>

          {emptyData && (
            <Card>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>
                  Empty Folders ({emptyData.emptyFolders.length})
                </Typography>
                {emptyData.emptyFolders.length === 0 ? (
                  <Alert severity="success" sx={{ mb: 2, borderRadius: 2.5 }}>No empty folders found on selected drives.</Alert>
                ) : (
                  <Stack sx={{ maxHeight: 170, overflowY: 'auto', mb: 2 }}>
                    {emptyData.emptyFolders.map((f) => (
                      <Stack key={f.path} direction="row" alignItems="center" spacing={1}>
                        <Checkbox size="small" checked={selFolders.includes(f.path)} onChange={() => toggleArr(selFolders, f.path, setSelFolders)} />
                        <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>{f.path}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                )}

                <Divider sx={{ my: 1.5 }} />

                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <Link2Off size={16} />
                  <Typography variant="subtitle2" fontWeight={700}>
                    Broken Shortcuts ({emptyData.brokenShortcuts.length})
                  </Typography>
                </Stack>
                {emptyData.brokenShortcuts.length === 0 ? (
                  <Alert severity="success" sx={{ borderRadius: 2.5 }}>No broken shortcuts found on Desktop or Start Menu.</Alert>
                ) : (
                  <Stack sx={{ maxHeight: 170, overflowY: 'auto' }}>
                    {emptyData.brokenShortcuts.map((s) => (
                      <Stack key={s.path} direction="row" alignItems="center" spacing={1}>
                        <Checkbox size="small" checked={selShortcuts.includes(s.path)} onChange={() => toggleArr(selShortcuts, s.path, setSelShortcuts)} />
                        <Box>
                          <Typography variant="caption" fontWeight={600} display="block">{s.name}</Typography>
                          <Typography variant="caption" color="text.secondary">Missing target: {s.missingTarget}</Typography>
                        </Box>
                      </Stack>
                    ))}
                  </Stack>
                )}
              </CardContent>
            </Card>
          )}
        </Stack>
      )}
    </Stack>
  );
};
