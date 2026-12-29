import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  Stack,
  Chip,
  Divider,
  IconButton,
  Paper
} from '@mui/material';
import {
  X,
  Mail,
  Globe,
  Code2,
  Scale,
  Building2,
  User,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onCheckUpdates?: () => void;
}

export const PulseTuneLogo: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="ptGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0f296e" />
        <stop offset="55%" stopColor="#0284c7" />
        <stop offset="100%" stopColor="#14b8a6" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="15" fill="url(#ptGrad)" />
    <path
      d="M12 32H22L27 18L33 46L39 24L43 36L46.5 32H52"
      stroke="#FFFFFF"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const DeveloperInfoDialog: React.FC<Props> = ({ open, onClose, onCheckUpdates }) => {
  const openLink = (url: string) => {
    window.pulseApi.openExternal(url);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 4,
          p: 0.5
        }
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1.5 }}>
        <Stack direction="row" spacing={1.75} alignItems="center">
          <PulseTuneLogo size={44} />
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="h6" lineHeight={1.2}>
                PulseTune
              </Typography>
              <Chip label="v1.5.0" size="small" color="primary" variant="outlined" />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Precision Windows Performance & System Maintenance Suite
            </Typography>
          </Box>
        </Stack>
        <IconButton onClick={onClose} size="small" aria-label="Close">
          <X size={18} />
        </IconButton>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 2.5 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5, lineHeight: 1.65 }}>
          PulseTune is an open-source Windows optimization, cleanup, and system monitoring dashboard
          engineered to eliminate background clutter, tune UI responsiveness, and keep storage
          healthy — while strictly preserving Windows smooth visual animations and personal data.
        </Typography>

        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3, mb: 2.5 }}>
          <Typography variant="overline" color="primary" sx={{ fontWeight: 700, letterSpacing: 1 }}>
            Developer Information
          </Typography>
          <Stack spacing={1.25} sx={{ mt: 1 }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <User size={16} />
              <Typography variant="body2" color="text.secondary" sx={{ minWidth: 96 }}>
                Developer
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                Tanym Barakah
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Building2 size={16} />
              <Typography variant="body2" color="text.secondary" sx={{ minWidth: 96 }}>
                Organization
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                NIHAR TECHNOLOGIES
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <Scale size={16} />
              <Typography variant="body2" color="text.secondary" sx={{ minWidth: 96 }}>
                License
              </Typography>
              <Chip label="GNU GPL-3.0" size="small" color="success" variant="outlined" />
            </Stack>
          </Stack>
        </Paper>

        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2.5 }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Mail size={15} />}
            endIcon={<ExternalLink size={13} />}
            onClick={() => openLink('mailto:tanymbarakah@nihartechnologies.com')}
          >
            tanymbarakah@nihartechnologies.com
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Globe size={15} />}
            endIcon={<ExternalLink size={13} />}
            onClick={() => openLink('https://nihartechnologies.com/')}
          >
            nihartechnologies.com
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Code2 size={15} />}
            endIcon={<ExternalLink size={13} />}
            onClick={() => openLink('https://tanymbarakah.github.io/')}
          >
            tanymbarakah.github.io
          </Button>
        </Stack>

        <Paper
          variant="outlined"
          sx={{
            p: 1.5,
            borderRadius: 2.5,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.25
          }}
        >
          <Box sx={{ mt: 0.25, color: 'primary.main' }}>
            <ShieldCheck size={18} />
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.55 }}>
            <strong>Copyright © 2026 NIHAR TECHNOLOGIES — Developed by Tanym Barakah.</strong>
            <br />
            Published as free, open-source software under the GNU General Public License v3.0 (GPL-3.0).
            You are free to use, study, share, and improve this software under the terms of the GPL-3.0
            license; provided on an &ldquo;as-is&rdquo; basis under standard open-source terms.
          </Typography>
        </Paper>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between' }}>
        {onCheckUpdates ? (
          <Button variant="outlined" size="small" onClick={onCheckUpdates}>
            Check for Updates
          </Button>
        ) : <Box />}
        <Button variant="contained" onClick={onClose}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};
