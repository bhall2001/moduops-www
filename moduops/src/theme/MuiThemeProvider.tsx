import React from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

// ModuOps app color palette
const MODUOPS_COLORS = {
  primary: {
    main: '#008080', // Teal - from ModuOps app
    light: '#4db6ac',
    dark: '#00695c',
    contrastText: '#ffffff',
  },
  secondary: {
    main: '#356BA1', // Blue accent
    light: '#5c8bbf',
    dark: '#234a6f',
    contrastText: '#ffffff',
  },
  error: {
    main: '#d32f2f',
  },
  warning: {
    main: '#f57c00',
  },
  success: {
    main: '#388e3c',
  },
  text: {
    primary: '#2e2e2e',
    secondary: '#666666',
  },
  background: {
    default: '#f5f5f5',
    paper: '#ffffff',
  },
};

// Detect dark mode from Docusaurus
function useDocusaurusColorMode() {
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const checkDarkMode = () => {
      setIsDark(document.documentElement.dataset.theme === 'dark');
    };

    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    return () => observer.disconnect();
  }, []);

  return isDark ? 'dark' : 'light';
}

function useMuiTheme() {
  const colorMode = useDocusaurusColorMode();

  return React.useMemo(
    () =>
      createTheme({
        palette: {
          mode: colorMode,
          primary: MODUOPS_COLORS.primary,
          secondary: MODUOPS_COLORS.secondary,
          error: MODUOPS_COLORS.error,
          warning: MODUOPS_COLORS.warning,
          success: MODUOPS_COLORS.success,
          text: colorMode === 'dark'
            ? { primary: '#ffffff', secondary: '#b0b0b0' }
            : MODUOPS_COLORS.text,
          background: colorMode === 'dark'
            ? { default: '#1b1b1d', paper: '#242526' }
            : MODUOPS_COLORS.background,
        },
        typography: {
          fontFamily: 'Roboto, Helvetica, Arial, sans-serif',
          h1: { fontSize: '2rem', fontWeight: 500 },
          h2: { fontSize: '1.5rem', fontWeight: 500 },
          h3: { fontSize: '1.25rem', fontWeight: 500 },
          h4: { fontSize: '1.125rem', fontWeight: 500 },
          h5: { fontSize: '1rem', fontWeight: 500 },
          h6: { fontSize: '0.875rem', fontWeight: 500 },
        },
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              body: {
                backgroundColor: 'transparent',
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                textTransform: 'none',
                borderRadius: 4,
              },
            },
            defaultProps: {
              disableElevation: true,
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                borderRadius: 8,
              },
            },
          },
          MuiPaper: {
            defaultProps: {
              elevation: 0,
            },
            styleOverrides: {
              root: {
                backgroundImage: 'none',
              },
            },
          },
          MuiTab: {
            styleOverrides: {
              root: {
                textTransform: 'none',
              },
            },
          },
          MuiListItemButton: {
            styleOverrides: {
              root: {
                borderRadius: 4,
                margin: '2px 8px',
                '&.Mui-selected': {
                  backgroundColor: 'rgba(0, 128, 128, 0.12)',
                  '&:hover': {
                    backgroundColor: 'rgba(0, 128, 128, 0.18)',
                  },
                },
              },
            },
          },
          MuiTableHead: {
            styleOverrides: {
              root: {
                '& .MuiTableCell-head': {
                  fontWeight: 600,
                  backgroundColor: colorMode === 'dark' ? '#333' : '#eeeeee',
                },
              },
            },
          },
          MuiTableRow: {
            styleOverrides: {
              root: {
                '&:hover': {
                  backgroundColor: colorMode === 'dark'
                    ? 'rgba(255, 255, 255, 0.04)'
                    : 'rgba(0, 0, 0, 0.04)',
                },
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                borderRadius: 4,
              },
            },
          },
          MuiAccordion: {
            styleOverrides: {
              root: {
                '&:before': {
                  display: 'none',
                },
                borderRadius: '8px !important',
                '&.Mui-expanded': {
                  margin: 0,
                },
              },
            },
          },
        },
      }),
    [colorMode]
  );
}

export default function MuiThemeProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const theme = useMuiTheme();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {children}
    </ThemeProvider>
  );
}
