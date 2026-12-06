import { createTheme, type Theme } from '@mui/material/styles';
import { ThemeName } from '@sage/shared';
import { evening, sage } from './palette';

const serif = '"Newsreader Variable", Newsreader, Georgia, serif';
const sans = '"Inter Variable", Inter, system-ui, sans-serif';

interface Scheme {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  primary: string;
  primaryText: string;
  secondary: string;
  ink: string;
  inkSecondary: string;
}

const schemes: Record<ThemeName, Scheme> = {
  meadow: {
    mode: 'light',
    background: sage.background,
    surface: sage.surface,
    primary: sage.primary,
    primaryText: sage.primaryText,
    secondary: sage.cream,
    ink: sage.ink,
    inkSecondary: sage.inkSecondary,
  },
  shoreline: {
    mode: 'light',
    background: sage.blueTint,
    surface: sage.surface,
    primary: sage.blue,
    primaryText: sage.blueText,
    secondary: sage.cream,
    ink: sage.ink,
    inkSecondary: sage.inkSecondary,
  },
  evening: {
    mode: 'dark',
    background: evening.background,
    surface: evening.surface,
    primary: evening.primary,
    primaryText: evening.primaryText,
    secondary: sage.cream,
    ink: evening.ink,
    inkSecondary: evening.inkSecondary,
  },
};

/** MUI theme shaped toward Material 3: soft shapes, quiet color, no all-caps. */
export function createSageTheme(name: ThemeName = ThemeName.Meadow): Theme {
  const s = schemes[name];
  return createTheme({
    palette: {
      mode: s.mode,
      primary: { main: s.primary, contrastText: sage.ink },
      secondary: { main: s.secondary, contrastText: sage.ink },
      // No red anywhere: "error" is dusty rose, used only for gentle attention.
      error: { main: sage.rose, contrastText: sage.ink },
      warning: { main: sage.cream, contrastText: sage.ink },
      info: { main: sage.blue, contrastText: sage.ink },
      success: { main: sage.primary, contrastText: sage.ink },
      background: { default: s.background, paper: s.surface },
      text: { primary: s.ink, secondary: s.inkSecondary },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: sans,
      h1: { fontFamily: serif, fontWeight: 400, fontSize: '2rem', lineHeight: 1.2 },
      h2: { fontFamily: serif, fontWeight: 400, fontSize: '1.75rem', lineHeight: 1.25 },
      h3: { fontFamily: serif, fontWeight: 500, fontSize: '1.25rem', lineHeight: 1.3 },
      subtitle1: { fontWeight: 500, fontSize: '0.9375rem', lineHeight: 1.4 },
      body1: { fontSize: '1rem', lineHeight: 1.5 },
      body2: { fontSize: '0.8125rem', lineHeight: 1.4 },
      button: { fontWeight: 500, fontSize: '0.9375rem', textTransform: 'none' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { WebkitFontSmoothing: 'antialiased' },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              transitionDuration: '0.01ms !important',
              animationDuration: '0.01ms !important',
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: { rounded: { borderRadius: 20 } },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: { borderRadius: 20, boxShadow: '0 8px 32px rgba(31, 42, 31, 0.06)' },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { borderRadius: 12, padding: '10px 20px' } },
      },
      MuiFab: {
        styleOverrides: { root: { boxShadow: '0 8px 24px rgba(31, 42, 31, 0.18)' } },
      },
      // Sage fails contrast as text, so the selected label uses ink.
      MuiBottomNavigationAction: {
        styleOverrides: {
          root: { color: s.inkSecondary, '&.Mui-selected': { color: s.ink } },
        },
      },
      MuiChip: {
        styleOverrides: { root: { borderRadius: 12 } },
      },
    },
  });
}

/** Responsive type sizes from the brief: greeting 32/40, page title 28/32. */
export const desktopTypeOverrides = {
  greeting: { xs: '2rem', sm: '2.5rem' },
  pageTitle: { xs: '1.75rem', sm: '2rem' },
} as const;
