import { createTheme } from '@mui/material/styles';

/**
 * Refined Apple macOS Sequoia-inspired frosted-glass theme built on Material UI.
 * Soft alabaster light palette (zero harsh glare) & obsidian midnight dark palette.
 */
export function buildPulseTheme(isDark: boolean) {
  return createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: isDark ? '#0A84FF' : '#007AFF',
        light: isDark ? '#5AC8FA' : '#389BFF',
        dark: isDark ? '#0060DF' : '#005EC4'
      },
      secondary: {
        main: isDark ? '#30D158' : '#16A34A'
      },
      success: {
        main: isDark ? '#30D158' : '#16A34A'
      },
      warning: {
        main: isDark ? '#FF9F0A' : '#D97706'
      },
      error: {
        main: isDark ? '#FF453A' : '#E11D48'
      },
      text: {
        primary: isDark ? '#F4F7FB' : '#18202F',
        secondary: isDark ? '#94A3B8' : '#59667A'
      },
      background: {
        default: isDark ? '#0B0F17' : '#E6EBF3',
        paper: isDark ? '#141A26' : '#F7F9FD'
      },
      divider: isDark ? 'rgba(255, 255, 255, 0.075)' : 'rgba(15, 23, 42, 0.075)'
    },
    shape: {
      borderRadius: 4
    },
    typography: {
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI Variable", "Segoe UI", Roboto, sans-serif',
      h4: { fontWeight: 700, letterSpacing: '-0.03em' },
      h5: { fontWeight: 700, letterSpacing: '-0.022em' },
      h6: { fontWeight: 650, letterSpacing: '-0.016em' },
      subtitle1: { fontWeight: 600, letterSpacing: '-0.012em' },
      subtitle2: { fontWeight: 600, letterSpacing: '0em' },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '-0.006em' }
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '@keyframes ptFadeSlideIn': {
            from: { opacity: 0, transform: 'translateY(6px)' },
            to: { opacity: 1, transform: 'translateY(0)' }
          },
          body: {
            background: isDark
              ? 'radial-gradient(ellipse at 18% -10%, rgba(10, 132, 255, 0.11), transparent 46%), radial-gradient(ellipse at 88% 110%, rgba(48, 209, 88, 0.06), transparent 42%), #0B0F17'
              : 'radial-gradient(ellipse at 18% -10%, rgba(0, 122, 255, 0.075), transparent 48%), radial-gradient(ellipse at 88% 110%, rgba(22, 163, 74, 0.045), transparent 44%), #E6EBF3'
          }
        }
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            transition: 'background-color 240ms ease, border-color 240ms ease, box-shadow 240ms ease'
          }
        }
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 16,
            backgroundColor: isDark ? 'rgba(20, 26, 38, 0.86)' : 'rgba(248, 250, 253, 0.88)',
            backdropFilter: 'blur(18px)',
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.06), 0 10px 30px rgba(0, 0, 0, 0.30)'
              : 'inset 0 1px 0 rgba(255,255,255,0.85), 0 1px 3px rgba(15, 23, 42, 0.035), 0 12px 28px rgba(15, 23, 42, 0.045)',
            transition: 'border-color 220ms ease, box-shadow 220ms ease, transform 200ms ease',
            '&:hover': {
              borderColor: isDark ? 'rgba(255, 255, 255, 0.13)' : 'rgba(15, 23, 42, 0.13)'
            }
          })
        }
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundColor: isDark ? '#141B27' : '#F4F7FC',
            backdropFilter: 'blur(26px)',
            border: isDark ? '1px solid rgba(255,255,255,0.11)' : '1px solid rgba(15,23,42,0.09)',
            boxShadow: isDark
              ? '0 28px 72px rgba(0, 0, 0, 0.62)'
              : '0 24px 60px rgba(15, 23, 42, 0.16)'
          }
        }
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            paddingLeft: 15,
            paddingRight: 15,
            boxShadow: 'none',
            transition: 'all 180ms cubic-bezier(0.25, 0.8, 0.25, 1)',
            '&:hover': {
              boxShadow: 'none',
              transform: 'translateY(-0.5px)'
            },
            '&:active': {
              transform: 'translateY(0)'
            }
          },
          containedPrimary: {
            background: isDark
              ? 'linear-gradient(180deg, #2193FF 0%, #0A84FF 100%)'
              : 'linear-gradient(180deg, #1F8AFF 0%, #007AFF 100%)',
            boxShadow: isDark
              ? 'inset 0 1px 0 rgba(255,255,255,0.22), 0 2px 8px rgba(10, 132, 255, 0.30)'
              : 'inset 0 1px 0 rgba(255,255,255,0.32), 0 2px 8px rgba(0, 122, 255, 0.24)',
            '&:hover': {
              background: isDark
                ? 'linear-gradient(180deg, #339DFF 0%, #148EFF 100%)'
                : 'linear-gradient(180deg, #2B92FF 0%, #006EE6 100%)',
              boxShadow: isDark
                ? 'inset 0 1px 0 rgba(255,255,255,0.25), 0 4px 12px rgba(10, 132, 255, 0.42)'
                : 'inset 0 1px 0 rgba(255,255,255,0.35), 0 4px 12px rgba(0, 122, 255, 0.32)'
            }
          },
          outlined: {
            color: isDark ? '#E2E8F0' : '#1E293B',
            borderColor: isDark ? 'rgba(255,255,255,0.13)' : 'rgba(15,23,42,0.14)',
            backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.58)',
            '&:hover': {
              borderColor: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.24)',
              backgroundColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.9)'
            }
          },
          outlinedError: {
            color: isDark ? '#FB7185' : '#BE123C',
            borderColor: isDark ? 'rgba(251, 113, 133, 0.30)' : 'rgba(190, 18, 60, 0.24)',
            backgroundColor: isDark ? 'rgba(251, 113, 133, 0.08)' : 'rgba(190, 18, 60, 0.05)',
            '&:hover': {
              borderColor: isDark ? 'rgba(251, 113, 133, 0.50)' : 'rgba(190, 18, 60, 0.42)',
              backgroundColor: isDark ? 'rgba(251, 113, 133, 0.14)' : 'rgba(190, 18, 60, 0.10)'
            }
          },
          containedError: {
            color: isDark ? '#FFE4E6' : '#9F1239',
            background: isDark ? 'rgba(225, 29, 72, 0.24)' : 'rgba(225, 29, 72, 0.11)',
            border: isDark ? '1px solid rgba(251, 113, 133, 0.35)' : '1px solid rgba(225, 29, 72, 0.25)',
            '&:hover': {
              background: isDark ? 'rgba(225, 29, 72, 0.36)' : 'rgba(225, 29, 72, 0.18)'
            }
          },
          containedSecondary: {
            background: isDark
              ? 'linear-gradient(180deg, #2193FF 0%, #0A84FF 100%)'
              : 'linear-gradient(180deg, #1F8AFF 0%, #007AFF 100%)',
            color: '#FFFFFF'
          },
          containedWarning: {
            background: isDark
              ? 'linear-gradient(180deg, #2193FF 0%, #0A84FF 100%)'
              : 'linear-gradient(180deg, #1F8AFF 0%, #007AFF 100%)',
            color: '#FFFFFF'
          }
        }
      },
      // Genuine Apple macOS / iOS Pill Switch
      MuiSwitch: {
        styleOverrides: {
          root: {
            width: 44,
            height: 24,
            padding: 0,
            display: 'flex',
            '&:active .MuiSwitch-thumb': {
              width: 22
            }
          },
          switchBase: {
            padding: 2,
            transitionDuration: '260ms',
            transitionTimingFunction: 'cubic-bezier(0.32, 1.25, 0.56, 1)',
            '&.Mui-checked': {
              transform: 'translateX(20px)',
              color: '#fff',
              '& + .MuiSwitch-track': {
                backgroundColor: isDark ? '#30D158' : '#34C759',
                opacity: 1,
                border: 0
              }
            }
          },
          thumb: {
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: '#FFFFFF',
            boxShadow: '0 2px 5px rgba(0, 0, 0, 0.26)',
            transition: 'width 180ms ease'
          },
          track: {
            borderRadius: 12,
            backgroundColor: isDark ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.16)',
            opacity: 1,
            transition: 'background-color 240ms ease'
          }
        }
      },
      // Sophisticated Apple Segmented Pill Tabs
      MuiTabs: {
        styleOverrides: {
          root: {
            minHeight: 38
          },
          indicator: {
            display: 'none'
          }
        }
      },
      MuiTab: {
        styleOverrides: {
          root: {
            minHeight: 36,
            padding: '6px 14px',
            borderRadius: 10,
            textTransform: 'none',
            fontWeight: 600,
            fontSize: 13,
            marginRight: 6,
            color: isDark ? '#94A3B8' : '#59667A',
            transition: 'all 200ms ease',
            '&:hover': {
              backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.045)',
              color: isDark ? '#F4F7FB' : '#18202F'
            },
            '&.Mui-selected': {
              backgroundColor: isDark ? 'rgba(10, 132, 255, 0.18)' : 'rgba(0, 122, 255, 0.12)',
              color: isDark ? '#60B2FF' : '#007AFF'
            }
          }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontWeight: 600
          }
        }
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            borderRadius: 999,
            height: 7,
            backgroundColor: isDark ? 'rgba(255,255,255,0.085)' : 'rgba(15,23,42,0.085)'
          },
          bar: {
            borderRadius: 999
          }
        }
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontSize: 11.5,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            color: isDark ? '#94A3B8' : '#59667A'
          },
          stickyHeader: {
            backgroundColor: isDark ? '#17202F' : '#ECEFF6'
          }
        }
      }
    }
  });
}
