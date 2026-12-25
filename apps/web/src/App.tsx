import { Alert, Box, Button, CircularProgress } from '@mui/material';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { DeviceDataProvider } from './components/DeviceDataProvider';
import { BringBackProvider } from './components/BringBackProvider';
import { KindToasts } from './components/KindToasts';
import { QuickAddProvider } from './components/QuickAddProvider';
import { ToastProvider } from './components/toast';
import { CategoriesScreen } from './screens/CategoriesScreen';
import { CategoryScreen } from './screens/CategoryScreen';
import { TagScreen } from './screens/TagScreen';
import { GoalScreen } from './screens/GoalScreen';
import { GoalsScreen } from './screens/GoalsScreen';
import { GoalsProvider } from './components/GoalsProvider';
import { useSession } from './lib/session';
import { EmailSignInScreen } from './screens/EmailSignInScreen';
import { JoinScreen } from './screens/JoinScreen';
import { ResetPasswordScreen } from './screens/ResetPasswordScreen';
import { PlaceholderScreen } from './screens/PlaceholderScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SetupScreen } from './screens/SetupScreen';
import { SignInScreen } from './screens/SignInScreen';
import { TodayScreen } from './screens/TodayScreen';

export function App() {
  const { state, retry } = useSession();
  const { pathname } = useLocation();

  // Links from invitations and emails work whether or not anyone is signed in.
  if (/^\/(invite\/|email-sign-in|reset-password)/.test(pathname)) {
    return (
      <Routes>
        <Route path="/invite/:token" element={<JoinScreen />} />
        <Route path="/email-sign-in" element={<EmailSignInScreen />} />
        <Route path="/reset-password" element={<ResetPasswordScreen />} />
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
        <DeviceDataProvider key={state.user.id} user={state.user}>
          <GoalsProvider>
            <QuickAddProvider>
              <ToastProvider>
                <BringBackProvider>
                  <KindToasts />
                  <AppShell>
                    <Routes>
                      <Route path="/" element={<TodayScreen />} />
                      <Route
                        path="/categories"
                        element={<CategoriesScreen />}
                      />
                      <Route
                        path="/categories/:id"
                        element={<CategoryScreen />}
                      />
                      <Route path="/tags/:id" element={<TagScreen />} />
                      <Route path="/goals" element={<GoalsScreen />} />
                      <Route path="/goals/:id" element={<GoalScreen />} />
                      <Route
                        path="/search"
                        element={<PlaceholderScreen title="Search" kindWords />}
                      />
                      <Route path="/settings/*" element={<SettingsScreen />} />
                      <Route
                        path="*"
                        element={<PlaceholderScreen title="Nothing here" />}
                      />
                    </Routes>
                  </AppShell>
                </BringBackProvider>
              </ToastProvider>
            </QuickAddProvider>
          </GoalsProvider>
        </DeviceDataProvider>
      );
  }
}
