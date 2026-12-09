import { CssBaseline, ThemeProvider } from '@mui/material';
import { type ReactNode, useMemo } from 'react';
import { useSession } from '../lib/session';
import { createSageTheme } from '../theme';

/** The Sage theme, shaped by the signed-in person's own choices. */
export function SageThemeProvider({ children }: { children: ReactNode }) {
  const { state } = useSession();
  // Someone remembered from before these settings existed has no values yet.
  const user = state.status === 'signedIn' ? state.user : null;
  const roundness = user?.checkboxRoundness;
  const style = user?.checkStyle;
  const theme = useMemo(
    () => createSageTheme(undefined, { roundness, style }),
    [roundness, style],
  );
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
