import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Stack,
  Box,
  Chip,
  LinearProgress,
  Alert,
  Paper,
  IconButton,
  Divider
} from '@mui/material';
import {
  ArrowUpCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  X
} from 'lucide-react';
import { UpdateAsset, UpdateInfo, UpdateProgress } from '../types';

interface Props {
  open: boolean;
  updateInfo: UpdateInfo | null;
  checking: boolean;
  downloading: boolean;
  progress: UpdateProgress | null;
  error: string | null;
  onClose: () => void;
  onCheckNow: () => void;
  onInstallAsset: (asset: UpdateAsset) => void;
}

export const UpdateDialog: React.FC<Props> = ({
  open,
  updateInfo,
  checking,
  downloading,
  progress,
  error,
  onClose,
  onCheckNow,
  onInstallAsset
}) => {
  const preferred = updateInfo?.preferredAsset || null;

  return (
    <Dialog open={open} onClose={downloading ? undefined : onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1.5 }}>
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box sx={{ color: updateInfo?.updateAvailable ? 'primary.main' : 'success.main', display: 'flex' }}>
            {updateInfo?.updateAvailable ? <ArrowUpCircle size={22} /> : <CheckCircle2 size={22} />}
          </Box>
          <Box>
            <Typography variant="h6" lineHeight={1.2}>
              Software Updates
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Direct GitHub Releases updater with SHA-256 verification
            </Typography>
          </Box>
        </Stack>
        {!downloading && (
          <IconButton size="small" onClick={onClose} aria-label="Close">
            <X size={18} />
          </IconButton>
        )}
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2.5 }}>
        {checking && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Checking GitHub Releases for new PulseTune versions...
            </Typography>
            <LinearProgress />
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2.5 }}>
            {error}
          </Alert>
        )}

        {updateInfo && !checking && (
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Chip label={`Installed: v${updateInfo.currentVersion}`} size="small" variant="outlined" />
              <Chip
                label={`Latest on GitHub: v${updateInfo.latestVersion}`}
                size="small"
                color={updateInfo.updateAvailable ? 'primary' : 'success'}
              />
              <Chip
                label={updateInfo.installMode === 'portable' ? 'Portable Mode' : 'Installed (MSI) Mode'}
                size="small"
                variant="outlined"
              />
            </Stack>

            {updateInfo.updateAvailable ? (
              <Alert severity="info" icon={<ArrowUpCircle size={18} />} sx={{ borderRadius: 2.5 }}>
                <Typography variant="body2" fontWeight={700}>
                  {updateInfo.releaseName} is ready to install!
                </Typography>
                <Typography variant="caption">
                  PulseTune will download the verified {preferred?.kind === 'msi' ? 'Windows MSI Installer' : 'Portable EXE'}, verify its SHA-256 checksum, and launch the upgrade automatically.
                </Typography>
              </Alert>
            ) : (
              <Alert severity="success" icon={<CheckCircle2 size={18} />} sx={{ borderRadius: 2.5 }}>
                You are already running the latest version of PulseTune (v{updateInfo.currentVersion}).
                Desktop notifications will alert you automatically whenever a new version is published on GitHub.
              </Alert>
            )}

            {updateInfo.notes && (
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5, maxHeight: 190, overflow: 'auto' }}>
                <Typography variant="overline" color="primary" fontWeight={700}>
                  Release Notes ({updateInfo.tagName})
                </Typography>
                <Typography
                  variant="caption"
                  component="pre"
                  color="text.secondary"
                  sx={{ m: 0, mt: 0.75, whiteSpace: 'pre-wrap', fontFamily: 'inherit', lineHeight: 1.55 }}
                >
                  {updateInfo.notes}
                </Typography>
              </Paper>
            )}

            {downloading && progress && (
              <Box>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.75 }}>
                  <Typography variant="caption" fontWeight={600} color="primary">
                    {progress.stage === 'downloading'
                      ? `Downloading update... ${progress.downloadedMB} MB / ${progress.totalMB} MB`
                      : progress.stage === 'verifying'
                      ? 'Verifying SHA-256 integrity checksum...'
                      : 'Launching installer / updated app...'}
                  </Typography>
                  <Typography variant="caption" fontWeight={700}>
                    {progress.percent}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant={progress.stage === 'downloading' ? 'determinate' : 'indeterminate'}
                  value={progress.percent}
                />
              </Box>
            )}

            <Stack direction="row" spacing={1} alignItems="center">
              <ShieldCheck size={15} />
              <Typography variant="caption" color="text.secondary">
                Downloads directly from official GitHub Releases (tanymbarakah/pulsetune) with automatic SHA-256 verification.
              </Typography>
            </Stack>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Stack direction="row" spacing={1}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshCw size={14} />}
            disabled={checking || downloading}
            onClick={onCheckNow}
          >
            Check Again
          </Button>
          {updateInfo?.releaseUrl && (
            <Button
              size="small"
              variant="text"
              endIcon={<ExternalLink size={14} />}
              onClick={() => window.pulseApi.openExternal(updateInfo.releaseUrl)}
            >
              GitHub Page
            </Button>
          )}
        </Stack>

        <Stack direction="row" spacing={1}>
          {!downloading && <Button onClick={onClose}>Close</Button>}
          {updateInfo?.updateAvailable && preferred && (
            <Button
              variant="contained"
              startIcon={<Download size={16} />}
              disabled={downloading || checking}
              onClick={() => onInstallAsset(preferred)}
            >
              {downloading
                ? 'Updating...'
                : `Update Now (${preferred.sizeMB} MB)`}
            </Button>
          )}
        </Stack>
      </DialogActions>
    </Dialog>
  );
};
