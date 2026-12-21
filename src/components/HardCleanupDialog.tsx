import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Stack,
  FormControlLabel,
  Checkbox,
  Alert,
  Box,
  Chip
} from '@mui/material';
import { Flame, AlertTriangle, ShieldCheck } from 'lucide-react';
import { HardCleanupOptions } from '../types';

interface Props {
  open: boolean;
  isAdmin: boolean;
  runningBrowsers: string[];
  inUseMB: number;
  optionalMB: number;
  onClose: () => void;
  onConfirm: (opts: HardCleanupOptions) => void;
}

export const HardCleanupDialog: React.FC<Props> = ({
  open,
  isAdmin,
  runningBrowsers,
  inUseMB,
  optionalMB,
  onClose,
  onConfirm
}) => {
  const [closeBrowsers, setCloseBrowsers] = useState(true);
  const [includeGradle, setIncludeGradle] = useState(false);
  const [includeWindowsUpdate, setIncludeWindowsUpdate] = useState(isAdmin);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <Box sx={{ color: 'error.main', display: 'flex' }}>
          <Flame size={22} />
        </Box>
        <Typography variant="h6" fontWeight={700}>
          Hard Cleanup (Deep Force Clean)
        </Typography>
      </DialogTitle>

      <DialogContent>
        <Alert severity="warning" icon={<AlertTriangle size={18} />} sx={{ mb: 2, borderRadius: 2.5 }}>
          Hard Cleanup permanently purges all unlocked temp/cache folders file-by-file, trims RAM working sets,
          and optionally closes open browsers so locked cache files ({inUseMB.toFixed(1)} MB currently in use) are fully reclaimed.
        </Alert>

        <Stack spacing={1}>
          <FormControlLabel
            control={<Checkbox checked={closeBrowsers} onChange={(e) => setCloseBrowsers(e.target.checked)} />}
            label={
              <Box>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="body2" fontWeight={600}>
                    Close open browsers before cleaning
                  </Typography>
                  {runningBrowsers.length > 0 && (
                    <Chip size="small" color="warning" label={`Open: ${runningBrowsers.join(', ')}`} sx={{ height: 20 }} />
                  )}
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  Releases locked cache handles in Firefox, Edge, Brave, Opera & Chrome (bookmarks & logins stay safe).
                </Typography>
              </Box>
            }
          />

          <FormControlLabel
            control={<Checkbox checked={includeGradle} onChange={(e) => setIncludeGradle(e.target.checked)} />}
            label={
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  Include Gradle Build Cache ({optionalMB.toFixed(1)} MB)
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Android Studio will re-download needed dependencies on next build.
                </Typography>
              </Box>
            }
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={includeWindowsUpdate && isAdmin}
                disabled={!isAdmin}
                onChange={(e) => setIncludeWindowsUpdate(e.target.checked)}
              />
            }
            label={
              <Box>
                <Typography variant="body2" fontWeight={600}>
                  Clean Windows Update Download Cache & Flush DNS {!isAdmin && '(Requires Admin)'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Purges C:\Windows\SoftwareDistribution\Download and flushes DNS resolver cache.
                </Typography>
              </Box>
            }
          />
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 2 }}>
          <ShieldCheck size={16} />
          <Typography variant="caption" color="text.secondary">
            Personal documents, passwords, bookmarks, and Windows smooth animations remain 100% protected.
          </Typography>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          color="error"
          startIcon={<Flame size={16} />}
          onClick={() => {
            onClose();
            onConfirm({
              closeBrowsers,
              includeGradle,
              includeWindowsUpdate: isAdmin && includeWindowsUpdate
            });
          }}
        >
          Run Hard Cleanup Now
        </Button>
      </DialogActions>
    </Dialog>
  );
};
