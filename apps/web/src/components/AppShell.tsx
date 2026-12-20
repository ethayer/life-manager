import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Divider,
  Fab,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { PageEndCard } from './AffirmationCard';
import {
  GearSixIcon,
  MagnifyingGlassIcon,
  PlantIcon,
  PlusIcon,
  SquaresFourIcon,
  SunHorizonIcon,
  type Icon,
} from '@phosphor-icons/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { categoryLook } from '../lib/categoryLook';
import { useQuickAdd } from '../lib/quickAdd';
import { useCategories } from '../lib/useTaskData';
import { CategoryIcon } from './CategoryIcon';
import { OfflineBanner } from './OfflineBanner';
import { TaskDetailHost } from './TaskDetail';
import { ViewingBanner } from './ViewingBanner';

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

export const RAIL_WIDTH = 88;
export const SIDEBAR_WIDTH = 240;

/** Page highlight on a white bar: the sage background, as in the design. */
const selectedSx = { color: 'text.primary', bgcolor: 'background.default' };

/** Under the main links: each category, one click from anywhere. */
function CategoryLinks({ currentCategory }: { currentCategory?: string }) {
  const categories = useCategories();
  if (!categories?.length) return null;
  return (
    <Stack component="section" aria-label="Categories" spacing={0.5}>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ px: 1.5, pb: 0.5 }}
      >
        Categories
      </Typography>
      <Stack
        component="ul"
        spacing={0.25}
        sx={{ listStyle: 'none', m: 0, p: 0 }}
      >
        {categories.map((c) => {
          const selected = c.id === currentCategory;
          return (
            <li key={c.id}>
              <Button
                component={Link}
                to={`/categories/${c.id}`}
                fullWidth
                aria-current={selected ? 'page' : undefined}
                startIcon={
                  <CategoryIcon
                    name={c.icon}
                    size={18}
                    color={categoryLook.text}
                  />
                }
                sx={{
                  justifyContent: 'flex-start',
                  gap: 0.25,
                  px: 1.5,
                  py: 0.5,
                  typography: 'body2',
                  color: 'text.secondary',
                  '&:hover': { bgcolor: 'background.default' },
                  ...(selected && selectedSx),
                }}
              >
                <Box
                  component="span"
                  sx={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {c.name}
                </Box>
              </Button>
            </li>
          );
        })}
      </Stack>
    </Stack>
  );
}

/** Desktop: the full sidebar with labels beside the icons. */
function Sidebar({
  current,
  currentCategory,
  onAdd,
}: {
  current: string;
  currentCategory?: string;
  onAdd: () => void;
}) {
  return (
    <Stack
      component="nav"
      aria-label="Main"
      spacing={3}
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        p: 2,
        position: 'sticky',
        top: 0,
        height: '100dvh',
        overflowY: 'auto',
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'background.default',
      }}
    >
      <Stack spacing={2}>
        <Stack
          component={Link}
          to="/"
          direction="row"
          spacing={1.5}
          sx={{
            alignItems: 'center',
            px: 0.5,
            color: 'text.primary',
            textDecoration: 'none',
          }}
        >
          <Box
            sx={{
              width: 32,
              height: 32,
              borderRadius: 2,
              bgcolor: 'background.default',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Box component="img" src="/favicon.svg" alt="" sx={{ width: 20 }} />
          </Box>
          <Typography variant="h3" component="span">
            Sage
          </Typography>
        </Stack>
        <Button
          variant="contained"
          fullWidth
          onClick={() => onAdd()}
          startIcon={<PlusIcon size={20} weight="light" />}
        >
          New task
        </Button>
      </Stack>
      <Stack
        component="ul"
        spacing={0.5}
        sx={{ listStyle: 'none', m: 0, p: 0 }}
      >
        {nav.map(({ label, path, icon: NavIcon }) => {
          const selected = current === path;
          return (
            <li key={path}>
              <Button
                component={Link}
                to={path}
                fullWidth
                aria-current={selected ? 'page' : undefined}
                startIcon={
                  <NavIcon size={22} weight={selected ? 'duotone' : 'light'} />
                }
                sx={{
                  justifyContent: 'flex-start',
                  gap: 0.5,
                  px: 1.5,
                  py: 1,
                  color: 'text.secondary',
                  '& .MuiButton-startIcon': {
                    color: selected ? 'primary.main' : 'inherit',
                  },
                  '&:hover': { bgcolor: 'background.default' },
                  ...(selected && selectedSx),
                }}
              >
                {label}
              </Button>
            </li>
          );
        })}
      </Stack>
      <Divider />
      <CategoryLinks currentCategory={currentCategory} />
    </Stack>
  );
}

/** Tablet: a white icon rail with small labels. */
function Rail({ current, onAdd }: { current: string; onAdd: () => void }) {
  const theme = useTheme();
  return (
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
        bgcolor: 'background.paper',
        borderRight: 1,
        borderColor: 'background.default',
      }}
    >
      <Tooltip title="New task" placement="right">
        <Fab
          color="primary"
          aria-label="New task"
          onClick={() => onAdd()}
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
              '&:hover': { bgcolor: 'background.default' },
              ...(selected && selectedSx),
            }}
          >
            <NavIcon
              size={24}
              weight={selected ? 'duotone' : 'light'}
              color={selected ? theme.palette.primary.main : undefined}
            />
            {label}
          </Button>
        );
      })}
    </Stack>
  );
}

/** The phone's scrolling page; each new page starts at the top. */
function PhoneScroller({
  pathname,
  children,
}: {
  pathname: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [pathname]);
  return (
    <Box
      ref={ref}
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        overscrollBehaviorY: 'contain',
      }}
    >
      {children}
    </Box>
  );
}

/**
 * Phone (under 600px): bottom bar and a round add button.
 * Tablet: a white icon rail. Desktop (1200px and up): the full sidebar.
 * Content stays centered at 720px.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('sm'));
  const desktop = useMediaQuery(theme.breakpoints.up('lg'));
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const quickAdd = useQuickAdd();
  // On a category page, new tasks start in that category.
  const onCategory = /^\/categories\/([^/]+)/.exec(pathname)?.[1];
  const add = () => quickAdd(onCategory ? { categoryId: onCategory } : {});
  // A tag's page sits under Categories, where its filters are.
  const navPath = pathname.startsWith('/tags/') ? '/categories' : pathname;
  const current =
    nav.find((n) => n.path !== '/' && navPath.startsWith(n.path))?.path ?? '/';

  // The wrapper is a size container so full-bleed banners can reach its edges
  // (50cqw) from inside the centred column.
  const content = (
    <Box sx={{ containerType: 'inline-size', overflowX: 'clip' }}>
      <Box
        component="main"
        sx={{
          // Settings sits beside its own section list, so it gets more room.
          maxWidth: pathname.startsWith('/settings')
            ? { xs: 720, md: 960 }
            : 720,
          mx: 'auto',
          px: { xs: 2, sm: 4 },
          pt: { xs: 3, sm: 5 },
          // Phone: room to scroll the last row clear of the round add button.
          pb: { xs: 11, sm: 6 },
        }}
      >
        {children}
        <PageEndCard key={pathname} pathname={pathname} />
      </Box>
    </Box>
  );

  if (wide) {
    return (
      <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
        {desktop ? (
          <Sidebar current={current} currentCategory={onCategory} onAdd={add} />
        ) : (
          <Rail current={current} onAdd={add} />
        )}
        {/* Keeps room for the page when the task pane is open beside it. */}
        <Box data-split-main sx={{ flex: 1, minWidth: { xs: 0, md: 360 } }}>
          <ViewingBanner />
          <OfflineBanner />
          {content}
        </Box>
        <TaskDetailHost />
      </Box>
    );
  }

  // Phone: the page scrolls inside its own box and the frame never moves.
  // When the whole document scrolls, the installed iPhone app can leave its
  // view offset from the page, so the bottom bar floats up and an opened
  // task sits off screen until you scroll back to it.
  return (
    <Box
      sx={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <PhoneScroller pathname={pathname}>
        <ViewingBanner />
        <OfflineBanner />
        {content}
      </PhoneScroller>
      <TaskDetailHost />
      <Fab
        color="primary"
        aria-label="New task"
        onClick={() => add()}
        sx={{
          position: 'fixed',
          right: 16,
          bottom: 'calc(80px + env(safe-area-inset-bottom))',
          zIndex: 'appBar',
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
          flexShrink: 0,
          zIndex: 'appBar',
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
