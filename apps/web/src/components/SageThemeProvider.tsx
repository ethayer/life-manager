import { CssBaseline, ThemeProvider } from '@mui/material';
import { CheckboxShape } from '@sage/shared';
import { type ReactNode, useMemo } from 'react';
import { useSession } from '../lib/session';
import { createSageTheme } from '../theme';

/** The Sage theme, shaped by the signed-in person's own choices. */
export function SageThemeProvider({ children }: { children: ReactNode }) {
  const { state } = useSession();
  // Someone remembered from before this setting existed has no value yet.
  const shape =
    (state.status === 'signedIn' && state.user.checkboxShape) ||
    CheckboxShape.Soft;
  const theme = useMemo(() => createSageTheme(undefined, shape), [shape]);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
