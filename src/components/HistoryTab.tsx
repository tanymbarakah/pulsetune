import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Stack,
  Button,
  Chip,
  Divider
} from '@mui/material';
import { History, Download, Trash2 } from 'lucide-react';
import { HistoryEntry } from '../types';

interface Props {
  entries: HistoryEntry[];
  onExport: (format: 'txt' | 'json') => void;
  onClear: () => void;
}

export const HistoryTab: React.FC<Props> = ({ entries, onExport, onClear }) => {
  const totalFreedMB = entries.reduce((s, e) => s + (e.freedMB || 0), 0);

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
              <History size={22} />
              <Box>
                <Typography variant="h6">Optimization History & Report Export</Typography>
                <Typography variant="caption" color="text.secondary">
                  {entries.length} logged actions • Total recorded space freed:{' '}
                  <strong>
                    {totalFreedMB >= 1024
                      ? `${(totalFreedMB / 1024).toFixed(2)} GB`
                      : `${totalFreedMB.toFixed(1)} MB`}
                  </strong>
                </Typography>
              </Box>
            </Stack>

            <Stack direction="row" spacing={1}>
              <Button variant="outlined" size="small" startIcon={<Download size={15} />} onClick={() => onExport('txt')} disabled={entries.length === 0}>
                Export TXT
              </Button>
              <Button variant="outlined" size="small" startIcon={<Download size={15} />} onClick={() => onExport('json')} disabled={entries.length === 0}>
                Export JSON
              </Button>
              <Button variant="text" color="error" size="small" startIcon={<Trash2 size={15} />} onClick={onClear} disabled={entries.length === 0}>
                Clear
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 2.5 }}>
          {entries.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
              No optimization actions logged yet. Run a cleanup, RAM boost, or parameter tune to record history here.
            </Typography>
          ) : (
            <Stack divider={<Divider flexItem />}>
              {entries.map((entry) => (
                <Stack
                  key={entry.id}
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                  sx={{ py: 1.5 }}
                >
                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={entry.category} color="primary" variant="outlined" sx={{ height: 21 }} />
                      <Typography variant="body2" fontWeight={700}>
                        {entry.title}
                      </Typography>
                      {typeof entry.freedMB === 'number' && entry.freedMB > 0 && (
                        <Chip size="small" color="success" label={`+${entry.freedMB.toFixed(1)} MB`} sx={{ height: 21 }} />
                      )}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.35 }}>
                      {entry.details}
                    </Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>
                    {new Date(entry.timestamp).toLocaleString()}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
};
