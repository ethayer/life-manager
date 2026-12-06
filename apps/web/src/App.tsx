import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { useSession } from './lib/session';
import { JoinScreen } from './screens/JoinScreen';
import { PlaceholderScreen } from './screens/PlaceholderScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SetupScreen } from './screens/SetupScreen';
import { SignInScreen } from './screens/SignInScreen';
import { TodayScreen } from './screens/TodayScreen';

export function App() {
  const { state, retry } = useSession();
  const { pathname } = useLocation();

  // Invitation links open the Join screen whether or not anyone is signed in.
  if (pathname.startsWith('/invite/')) {
    return (
      <Routes>
        <Route path="/invite/:token" element={<JoinScreen />} />
      </Routes>
    );
  }

  switch (state.status) {
    case 'loading':
      return (
        <Box
          sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}
        >
          <CircularProgress aria-label="Loading" />
        </Box>
      );
    case 'unreachable':
      return (
        <Box
          sx={{
            minHeight: '100dvh',
            display: 'grid',
            placeItems: 'center',
            p: 2,
          }}
        >
          <Alert
            severity="info"
            action={<Button onClick={retry}>Try again</Button>}
          >
            Sage can’t reach its server right now.
          </Alert>
        </Box>
      );
    case 'needsSetup':
      return <SetupScreen />;
    case 'signedOut':
      return <SignInScreen />;
    case 'signedIn':
      return (
        <AppShell>
          <Routes>
            <Route path="/" element={<TodayScreen />} />
            <Route
              path="/categories"
              element={<PlaceholderScreen title="Categories" />}
            />
            <Route
              path="/goals"
              element={<PlaceholderScreen title="Goals" />}
            />
            <Route
              path="/search"
              element={<PlaceholderScreen title="Search" />}
            />
            <Route path="/settings" element={<SettingsScreen />} />
            <Route
              path="*"
              element={<PlaceholderScreen title="Nothing here" />}
            />
          </Routes>
        </AppShell>
      );
  }
}
