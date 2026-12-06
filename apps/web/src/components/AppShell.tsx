import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Fab,
  Stack,
  Tooltip,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  GearSixIcon,
  MagnifyingGlassIcon,
  PlantIcon,
  PlusIcon,
  SquaresFourIcon,
  SunHorizonIcon,
  type Icon,
} from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { OfflineBanner } from './OfflineBanner';

interface NavItem {
  label: string;
  path: string;
  icon: Icon;
  railOnly?: boolean;
}

const nav: NavItem[] = [
  { label: 'Today', path: '/', icon: SunHorizonIcon },
  { label: 'Categories', path: '/categories', icon: SquaresFourIcon },
  { label: 'Goals', path: '/goals', icon: PlantIcon },
  {
    label: 'Search',
    path: '/search',
    icon: MagnifyingGlassIcon,
    railOnly: true,
  },
  { label: 'Settings', path: '/settings', icon: GearSixIcon },
];

const RAIL_WIDTH = 88;

/**
 * Phone (under 600px): bottom bar and a round add button.
 * Tablet and desktop: left rail with a New task button, content centered at 720px.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('sm'));
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const current =
    nav.find((n) => n.path !== '/' && pathname.startsWith(n.path))?.path ?? '/';

  const content = (
    <Box
      component="main"
      sx={{
        maxWidth: 720,
        mx: 'auto',
        px: { xs: 2, sm: 4 },
        pt: { xs: 3, sm: 5 },
        pb: { xs: 16, sm: 6 },
      }}
    >
      {children}
    </Box>
  );

  if (wide) {
    return (
      <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
        <Stack
          component="nav"
          aria-label="Main"
          spacing={1}
          sx={{
            width: RAIL_WIDTH,
            flexShrink: 0,
            alignItems: 'center',
            py: 3,
            position: 'sticky',
            top: 0,
            height: '100dvh',
          }}
        >
          <Tooltip title="New task" placement="right">
            <Fab
              color="primary"
              aria-label="New task"
              sx={{ mb: 3, borderRadius: 4 }}
            >
              <PlusIcon size={24} />
            </Fab>
          </Tooltip>
          {nav.map(({ label, path, icon: NavIcon }) => {
            const selected = current === path;
            return (
              <Button
                key={path}
                component={Link}
                to={path}
                aria-current={selected ? 'page' : undefined}
                sx={{
                  flexDirection: 'column',
                  gap: 0.5,
                  minWidth: 72,
                  px: 1,
                  py: 1,
                  color: 'text.secondary',
                  fontSize: '0.75rem',
                  ...(selected && {
                    color: 'text.primary',
                    bgcolor: 'background.paper',
                  }),
                }}
              >
                <NavIcon size={24} weight={selected ? 'duotone' : 'light'} />
                {label}
              </Button>
            );
          })}
        </Stack>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <OfflineBanner />
          {content}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100dvh' }}>
      <OfflineBanner />
      {content}
      <Fab
        color="primary"
        aria-label="New task"
        sx={{
          position: 'fixed',
          right: 16,
          bottom: 'calc(80px + env(safe-area-inset-bottom))',
        }}
      >
        <PlusIcon size={24} />
      </Fab>
      <BottomNavigation
        component="nav"
        aria-label="Main"
        showLabels
        value={current}
        onChange={(_, path: string) => navigate(path)}
        sx={{
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          height: 'calc(64px + env(safe-area-inset-bottom))',
          pb: 'env(safe-area-inset-bottom)',
          bgcolor: 'background.paper',
        }}
      >
        {nav
          .filter((n) => !n.railOnly)
          .map(({ label, path, icon: NavIcon }) => (
            <BottomNavigationAction
              key={path}
              label={label}
              value={path}
              icon={
                <NavIcon
                  size={24}
                  weight={current === path ? 'duotone' : 'light'}
                />
              }
            />
          ))}
      </BottomNavigation>
    </Box>
  );
}
