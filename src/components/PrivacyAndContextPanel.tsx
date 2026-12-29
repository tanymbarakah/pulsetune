import React, { useEffect, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Switch,
  Chip,
  Divider,
  Alert,
  Button
} from '@mui/material';
import { Shield, MousePointerClick, RefreshCw, User } from 'lucide-react';
import { ContextMenuHandlerItem, PrivacySettings } from '../types';

interface Props {
  mode: 'privacy' | 'contextMenu';
  isAdmin: boolean;
  onRelaunchAdmin: () => void;
  onNotify: (msg: string, severity?: 'success' | 'info' | 'warning' | 'error') => void;
  onLogHistory: (title: string, details: string) => void;
}

const PRIVACY_ITEMS: { key: keyof PrivacySettings; title: string; desc: string; admin?: boolean }[] = [
  { key: 'adIdDisabled', title: 'Disable Windows Advertising ID', desc: 'Prevents apps from using your Windows advertising ID for cross-app ad tracking.' },
  { key: 'tailoredDisabled', title: 'Disable Tailored Diagnostic Experiences', desc: 'Stops Microsoft from using diagnostic data to show personalized tips & recommendations.' },
  { key: 'bingSearchDisabled', title: 'Disable Start Menu Web / Bing Suggestions', desc: 'Keeps Windows Search focused locally on your PC apps and files.' },
  { key: 'feedbackDisabled', title: 'Disable Windows Feedback Prompts', desc: 'Sets Windows feedback frequency to Never.' },
  { key: 'activityHistoryDisabled', title: 'Disable Activity History Timeline Sync', desc: 'Prevents Windows from collecting and uploading app/file activity history.', admin: true },
  { key: 'telemetryMinimized', title: 'Minimize Windows Diagnostic Telemetry', desc: 'Sets Windows DataCollection AllowTelemetry policy to Security/Minimal level.', admin: true }
];

export const PrivacyAndContextPanel: React.FC<Props> = ({
  mode,
  isAdmin,
  onRelaunchAdmin,
  onNotify,
  onLogHistory
}) => {
  const [privacy, setPrivacy] = useState<PrivacySettings | null>(null);
  const [handlers, setHandlers] = useState<ContextMenuHandlerItem[]>([]);
  const [busy, setBusy] = useState(false);

  const loadPrivacy = async () => {
    try {
      setPrivacy(await window.pulseApi.getPrivacySettings());
    } catch {}
  };

  const loadContextMenu = async () => {
    setBusy(true);
    try {
      const res = await window.pulseApi.listContextMenuHandlers();
      setHandlers(res.items);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (mode === 'privacy') loadPrivacy();
    else loadContextMenu();
  }, [mode]);

  if (mode === 'privacy') {
    return (
      <Stack spacing={2}>
        {!isAdmin && (
          <Alert
            severity="info"
            icon={<User size={18} />}
            sx={{ borderRadius: 2.5 }}
            action={<Button size="small" variant="outlined" color="inherit" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>Run as Admin</Button>}
          >
            User-level privacy shields apply immediately. Policy-level Telemetry & Activity History toggles require Admin mode.
          </Alert>
        )}
        <Card>
          <CardContent sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 1.5 }}>
              <Shield size={20} />
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Windows 11 Privacy & Telemetry Shield</Typography>
                <Typography variant="caption" color="text.secondary">
                  All privacy settings are 100% reversible — toggle off anytime to restore Windows defaults
                </Typography>
              </Box>
            </Stack>
            <Divider sx={{ mb: 1 }} />
            <Stack divider={<Divider flexItem />}>
              {PRIVACY_ITEMS.map((item) => {
                const checked = Boolean(privacy?.[item.key]);
                return (
                  <Stack key={item.key} direction="row" justifyContent="space-between" alignItems="center" spacing={2} sx={{ py: 1.35 }}>
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" fontWeight={600}>{item.title}</Typography>
                        {item.admin && <Chip size="small" label="Admin" variant="outlined" color="warning" sx={{ height: 19, fontSize: 10.5 }} />}
                      </Stack>
                      <Typography variant="caption" color="text.secondary">{item.desc}</Typography>
                    </Box>
                    <Switch
                      checked={checked}
                      disabled={busy || (item.admin && !isAdmin)}
                      onChange={async (e) => {
                        setBusy(true);
                        try {
                          const res = await window.pulseApi.setPrivacySetting(item.key, e.target.checked);
                          if (res.ok) {
                            onLogHistory(`Privacy: ${item.title}`, e.target.checked ? 'Hardened (ON)' : 'Restored Default');
                            onNotify(`${item.title} ${e.target.checked ? 'enabled' : 'restored'}`, 'success');
                            await loadPrivacy();
                          } else {
                            onNotify(res.message || 'Admin required', 'warning');
                          }
                        } finally {
                          setBusy(false);
                        }
                      }}
                    />
                  </Stack>
                );
              })}
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      {!isAdmin && (
        <Alert
          severity="warning"
          icon={<User size={18} />}
          sx={{ borderRadius: 2.5 }}
          action={<Button size="small" variant="outlined" color="inherit" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>Run as Admin</Button>}
        >
          Toggling third-party shell context menu extensions in HKEY_CLASSES_ROOT requires Administrator mode.
        </Alert>
      )}
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Stack direction="row" spacing={1.25} alignItems="center">
              <MousePointerClick size={20} />
              <Box>
                <Typography variant="subtitle1" fontWeight={700}>Right-Click Context Menu Item Manager</Typography>
                <Typography variant="caption" color="text.secondary">
                  Safely enable or disable third-party right-click shell extensions without deleting them
                </Typography>
              </Box>
            </Stack>
            <Button size="small" variant="outlined" startIcon={<RefreshCw size={14} />} onClick={loadContextMenu} disabled={busy}>
              Refresh
            </Button>
          </Stack>
          <Divider sx={{ mb: 1 }} />
          {handlers.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No third-party shell context menu extensions detected.
            </Typography>
          ) : (
            <Stack divider={<Divider flexItem />} sx={{ maxHeight: 400, overflowY: 'auto' }}>
              {handlers.map((h) => (
                <Stack key={h.id} direction="row" justifyContent="space-between" alignItems="center" sx={{ py: 1.25 }}>
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" fontWeight={600}>{h.name}</Typography>
                      <Chip size="small" variant="outlined" label={h.scope} sx={{ height: 20, fontSize: 10.5 }} />
                    </Stack>
                    <Typography variant="caption" color="text.secondary">{h.clsid}</Typography>
                  </Box>
                  <Switch
                    checked={h.enabled}
                    disabled={busy || !isAdmin}
                    onChange={async (e) => {
                      setBusy(true);
                      try {
                        const res = await window.pulseApi.toggleContextMenuHandler(h.id, e.target.checked);
                        if (res.ok) {
                          onLogHistory(`Context Menu: ${h.name}`, e.target.checked ? 'Enabled' : 'Disabled');
                          onNotify(`${h.name} ${e.target.checked ? 'enabled' : 'disabled'}`, 'success');
                          await loadContextMenu();
                        } else {
                          onNotify(res.message || 'Admin required', 'warning');
                        }
                      } finally {
                        setBusy(false);
                      }
                    }}
                  />
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
};
