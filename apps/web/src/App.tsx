import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { PlaceholderScreen } from './screens/PlaceholderScreen';
import { TodayScreen } from './screens/TodayScreen';

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<TodayScreen />} />
        <Route
          path="/categories"
          element={<PlaceholderScreen title="Categories" />}
        />
        <Route path="/goals" element={<PlaceholderScreen title="Goals" />} />
        <Route path="/search" element={<PlaceholderScreen title="Search" />} />
        <Route
          path="/settings"
          element={<PlaceholderScreen title="Settings" />}
        />
        <Route path="*" element={<PlaceholderScreen title="Nothing here" />} />
      </Routes>
    </AppShell>
  );
}
