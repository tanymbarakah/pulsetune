import { createTheme } from '@mui/material/styles';

export function buildPulseTheme(isDark: boolean) {
  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: isDark ? '#38bdf8' : '#0284c7',
        light: isDark ? '#7dd3fc' : '#38bdf8',
        dark: isDark ? '#0284c7' : '#0369a1'
      },
      secondary: {
        main: isDark ? '#2dd4bf' : '#0d9488'
      },
      success: {
        main: isDark ? '#34d399' : '#059669'
      },
      warning: {
        main: isDark ? '#fbbf24' : '#d97706'
      },
      error: {
        main: isDark ? '#f87171' : '#dc2626'
      },
      background: {
        default: isDark ? '#0b1120' : '#f3f6fb',
        paper: isDark ? '#111b2e' : '#ffffff'
      },
      divider: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)'
    },
    shape: {
      borderRadius: 16
    },
    typography: {
      fontFamily: '"Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, sans-serif',
      h4: { fontWeight: 700, letterSpacing: '-0.02em' },
      h5: { fontWeight: 700, letterSpacing: '-0.015em' },
      h6: { fontWeight: 600, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 }
    },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            transition: 'background-color 220ms ease, border-color 220ms ease, box-shadow 220ms ease, transform 180ms ease'
          }
        }
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 18,
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: isDark
              ? '0 4px 20px rgba(0, 0, 0, 0.22)'
              : '0 4px 20px rgba(15, 23, 42, 0.04)',
            transition: 'border-color 200ms ease, box-shadow 200ms ease, transform 180ms ease'
          })
        }
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            paddingLeft: 16,
            paddingRight: 16,
            transition: 'all 180ms cubic-bezier(0.4, 0, 0.2, 1)'
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            fontWeight: 600
          }
        }
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            height: 8
          },
          bar: {
            borderRadius: 999
          }
        }
      }
    }
  });
}
