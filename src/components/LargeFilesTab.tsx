import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  Checkbox,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import { FileSearch, Trash2, HardDrive, AlertTriangle } from 'lucide-react';
import { DriveInfo, LargeJunkFile } from '../types';

interface Props {
  drives: DriveInfo[];
  files: LargeJunkFile[];
  scanning: boolean;
  busyAction: string | null;
  onScan: (drives: string[], minSizeMB: number) => void;
  onDeletePaths: (paths: string[]) => void;
}

export const LargeFilesTab: React.FC<Props> = ({
  drives,
  files,
  scanning,
  busyAction,
  onScan,
  onDeletePaths
}) => {
  const [selectedDrives, setSelectedDrives] = useState<string[]>(['C']);
  const [minSizeMB, setMinSizeMB] = useState<number>(50);
  const [checkedPaths, setCheckedPaths] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const toggleDrive = (letter: string) => {
    setSelectedDrives((prev) =>
      prev.includes(letter) ? prev.filter((x) => x !== letter) : [...prev, letter]
    );
  };

  const togglePath = (p: string) => {
    setCheckedPaths((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const selectedSizeMB = files
    .filter((f) => checkedPaths.includes(f.path))
    .reduce((s, f) => s + f.sizeMB, 0);

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
            spacing={2}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <FileSearch size={22} />
              <Box>
                <Typography variant="h6">Large Junk & Old Installer Finder</Typography>
                <Typography variant="caption" color="text.secondary">
                  Safely locates oversized .tmp, .log, .bak, .dmp files and old .exe/.msi installers without touching system folders
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap" useFlexGap>
              <Select
                size="small"
                value={minSizeMB}
                onChange={(e) => setMinSizeMB(Number(e.target.value))}
                sx={{ minWidth: 110, borderRadius: 2.5 }}
              >
                <MenuItem value={25}>25+ MB</MenuItem>
                <MenuItem value={50}>50+ MB</MenuItem>
                <MenuItem value={100}>100+ MB</MenuItem>
                <MenuItem value={250}>250+ MB</MenuItem>
              </Select>
              <Button
                variant="contained"
                startIcon={<FileSearch size={16} />}
                disabled={scanning || selectedDrives.length === 0 || busyAction !== null}
                onClick={() => {
                  setCheckedPaths([]);
                  onScan(selectedDrives, minSizeMB);
                }}
              >
                {scanning ? 'Scanning...' : 'Scan Selected Drives'}
              </Button>
            </Stack>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap alignItems="center">
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              DRIVES:
            </Typography>
            {drives.map((d) => {
              const active = selectedDrives.includes(d.letter);
              return (
                <Chip
                  key={d.letter}
                  icon={<HardDrive size={14} />}
                  label={`${d.letter}: (${d.freeGB} GB free)`}
                  color={active ? 'primary' : 'default'}
                  variant={active ? 'filled' : 'outlined'}
                  onClick={() => toggleDrive(d.letter)}
                />
              );
            })}
          </Stack>
        </CardContent>
      </Card>

      <Alert severity="warning" icon={<AlertTriangle size={18} />} sx={{ borderRadius: 3 }}>
        Nothing is deleted automatically. Review each file path carefully and check only items you want to permanently remove.
      </Alert>

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              Scan Results ({files.length} files found)
            </Typography>
            <Button
              variant="contained"
              color="error"
              size="small"
              startIcon={<Trash2 size={15} />}
              disabled={checkedPaths.length === 0 || busyAction !== null}
              onClick={() => setConfirmOpen(true)}
            >
              Delete Selected ({checkedPaths.length} • {selectedSizeMB.toFixed(1)} MB)
            </Button>
          </Stack>

          {files.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
              Click "Scan Selected Drives" above to search for large temporary files, logs, and old installers.
            </Typography>
          ) : (
            <TableContainer sx={{ maxHeight: 420 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox" />
                    <TableCell>File Name & Path</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Size</TableCell>
                    <TableCell>Modified</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {files.map((f) => (
                    <TableRow key={f.path} hover>
                      <TableCell padding="checkbox">
                        <Checkbox
                          size="small"
                          checked={checkedPaths.includes(f.path)}
                          onChange={() => togglePath(f.path)}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>{f.name}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                          {f.path}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={f.category}
                          color={f.category === 'Installer' ? 'primary' : 'warning'}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{f.sizeMB} MB</TableCell>
                      <TableCell>
                        <Typography variant="caption" color="text.secondary">
                          {new Date(f.modified).toLocaleDateString()}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Confirm Permanent Deletion</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            Permanently delete <strong>{checkedPaths.length}</strong> selected file(s) ({selectedSizeMB.toFixed(1)} MB)?
            This action bypasses the Recycle Bin and cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              setConfirmOpen(false);
              onDeletePaths(checkedPaths);
              setCheckedPaths([]);
            }}
          >
            Delete Permanently
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};
