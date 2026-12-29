import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Switch,
  Chip,
  Divider,
  Alert
} from '@mui/material';
import { Power, RefreshCw, Shield, User } from 'lucide-react';
import { StartupItem } from '../types';

interface Props {
  items: StartupItem[];
  isAdmin: boolean;
  busyAction: string | null;
  onRefresh: () => void;
  onToggle: (item: StartupItem, enable: boolean) => void;
  onRelaunchAdmin: () => void;
}

export const StartupTab: React.FC<Props> = ({
  items,
  isAdmin,
  busyAction,
  onRefresh,
  onToggle,
  onRelaunchAdmin
}) => {
  const enabledCount = items.filter((i) => i.enabled).length;

  return (
    <Stack spacing={2.5}>
      <Card>
        <CardContent sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Power size={22} />
              <Box>
                <Typography variant="h6">Windows Startup Manager</Typography>
                <Typography variant="caption" color="text.secondary">
                  Control which apps launch automatically at sign-in ({enabledCount} active / {items.length} total)
                </Typography>
              </Box>
            </Stack>
            <Button variant="outlined" size="small" startIcon={<RefreshCw size={15} />} onClick={onRefresh} disabled={busyAction !== null}>
              Refresh
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {!isAdmin && (
        <Alert
          severity="info"
          icon={<User size={18} />}
          sx={{ borderRadius: 3 }}
          action={
            <Button size="small" variant="outlined" color="inherit" startIcon={<Shield size={14} />} onClick={onRelaunchAdmin}>
              Run as Admin
            </Button>
          }
        >
          Current User (HKCU) startup items can be toggled immediately. System-wide (HKLM) entries require Administrator privileges.
        </Alert>
      )}

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          {items.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
              No startup entries found.
            </Typography>
          ) : (
            <Stack divider={<Divider flexItem />}>
              {items.map((item) => (
                <Stack
                  key={`${item.scope}-${item.name}`}
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1.25}
                  sx={{ py: 1.5 }}
                >
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" fontWeight={700}>
                        {item.name}
                      </Typography>
                      <Chip
                        size="small"
                        variant="outlined"
                        label={item.scope}
                        color={item.scope === 'HKLM' ? 'warning' : 'primary'}
                        sx={{ height: 20, fontSize: 11 }}
                      />
                      <Chip
                        size="small"
                        label={item.enabled ? 'Enabled' : 'Disabled'}
                        color={item.enabled ? 'success' : 'default'}
                        sx={{ height: 20, fontSize: 11 }}
                      />
                    </Stack>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', mt: 0.35, wordBreak: 'break-all' }}
                    >
                      {item.command}
                    </Typography>
                  </Box>
                  <Switch
                    checked={item.enabled}
                    disabled={busyAction !== null || (item.requiresAdmin && !isAdmin)}
                    onChange={(e) => onToggle(item, e.target.checked)}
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
