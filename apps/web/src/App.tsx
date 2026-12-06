import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { TodayPage } from './pages/TodayPage';

export function App() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<TodayPage />} />
        <Route path="/categories" element={<PlaceholderPage title="Categories" />} />
        <Route path="/goals" element={<PlaceholderPage title="Goals" />} />
        <Route path="/search" element={<PlaceholderPage title="Search" />} />
        <Route path="/settings" element={<PlaceholderPage title="Settings" />} />
        <Route path="*" element={<PlaceholderPage title="Nothing here" />} />
      </Routes>
    </AppShell>
  );
}
