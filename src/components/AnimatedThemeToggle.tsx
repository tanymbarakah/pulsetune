import React from 'react';
import { Box, Typography, Tooltip } from '@mui/material';
import { Monitor, Sun, Moon } from 'lucide-react';
import { ThemeMode } from '../types';

interface Props {
  value: ThemeMode;
  isDark: boolean;
  onChange: (mode: ThemeMode) => void;
}

const MODES: { id: ThemeMode; label: string; tip: string; icon: React.ReactNode }[] = [
  { id: 'system', label: 'Auto', tip: 'Follow Windows System Theme', icon: <Monitor size={13.5} /> },
  { id: 'light', label: 'Light', tip: 'Force Soft Light Theme', icon: <Sun size={13.5} /> },
  { id: 'dark', label: 'Dark', tip: 'Force Midnight Dark Theme', icon: <Moon size={13.5} /> }
];

export const AnimatedThemeToggle: React.FC<Props> = ({ value, isDark, onChange }) => {
  const activeIdx = Math.max(0, MODES.findIndex((m) => m.id === value));

  return (
    <Box
      role="radiogroup"
      aria-label="Theme Mode"
      sx={{
        position: 'relative',
        display: 'inline-grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        alignItems: 'center',
        p: '3px',
        width: 210,
        height: 36,
        borderRadius: '999px',
        bgcolor: isDark ? 'rgba(255, 255, 255, 0.065)' : 'rgba(15, 23, 42, 0.065)',
        border: isDark ? '1px solid rgba(255, 255, 255, 0.09)' : '1px solid rgba(15, 23, 42, 0.08)',
        boxShadow: isDark
          ? 'inset 0 1px 3px rgba(0, 0, 0, 0.4)'
          : 'inset 0 1px 2px rgba(15, 23, 42, 0.07)',
        userSelect: 'none'
      }}
    >
      {/* Fluid Spring-Animated Sliding Glass Thumb */}
      <Box
        sx={{
          position: 'absolute',
          top: '3px',
          left: '3px',
          width: 'calc((100% - 6px) / 3)',
          height: 'calc(100% - 6px)',
          borderRadius: '999px',
          transform: `translateX(${activeIdx * 100}%)`,
          transition: 'transform 340ms cubic-bezier(0.32, 1.28, 0.56, 1), background-color 240ms ease, box-shadow 240ms ease',
          bgcolor: isDark ? 'rgba(30, 41, 59, 0.96)' : 'rgba(255, 255, 255, 0.95)',
          border: isDark ? '1px solid rgba(255, 255, 255, 0.14)' : '1px solid rgba(15, 23, 42, 0.06)',
          boxShadow: isDark
            ? '0 2px 8px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255,255,255,0.12)'
            : '0 2px 8px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255,255,255,0.9)',
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      {MODES.map((m) => {
        const active = m.id === value;
        return (
          <Tooltip key={m.id} title={m.tip} arrow>
            <Box
              component="button"
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(m.id)}
              sx={{
                position: 'relative',
                zIndex: 1,
                border: 0,
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                height: '100%',
                px: 0.75,
                borderRadius: '999px',
                color: active
                  ? isDark
                    ? '#F8FAFC'
                    : '#0F172A'
                  : isDark
                  ? 'rgba(148, 163, 184, 0.85)'
                  : 'rgba(71, 85, 105, 0.85)',
                transition: 'color 220ms ease',
                '&:hover': {
                  color: isDark ? '#F8FAFC' : '#0F172A'
                },
                '& svg': {
                  transition: 'transform 320ms cubic-bezier(0.32, 1.28, 0.56, 1), color 220ms ease',
                  transform: active
                    ? m.id === 'light'
                      ? 'rotate(35deg) scale(1.08)'
                      : m.id === 'dark'
                      ? 'rotate(-14deg) scale(1.08)'
                      : 'scale(1.08)'
                    : 'scale(0.96)',
                  color: active
                    ? m.id === 'light'
                      ? '#F59E0B'
                      : m.id === 'dark'
                      ? '#38BDF8'
                      : isDark
                      ? '#0A84FF'
                      : '#007AFF'
                    : 'inherit'
                }
              }}
            >
              {m.icon}
              <Typography
                variant="caption"
                sx={{
                  fontSize: 11.5,
                  fontWeight: active ? 700 : 500,
                  letterSpacing: '-0.01em',
                  lineHeight: 1
                }}
              >
                {m.label}
              </Typography>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
};
