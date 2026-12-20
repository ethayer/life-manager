import {
  Box,
  Card,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  ArchiveIcon,
  ArrowLeftIcon,
  CaretRightIcon,
  HardDrivesIcon,
  type Icon,
  LeafIcon,
  PaletteIcon,
  ShieldCheckIcon,
  TagIcon,
  UserCircleIcon,
  UsersThreeIcon,
} from '@phosphor-icons/react';
import { can } from '@sage/shared';
import type { ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AccountCard } from '../components/AccountCard';
import { AffirmationsCard } from '../components/AffirmationsCard';
import { PhrasesCard } from '../components/PhrasesCard';
import { WeatherPlaceCard } from '../components/WeatherPlaceCard';
import { AppearanceCard } from '../components/AppearanceCard';
import { ArchiveCard } from '../components/ArchiveCard';
import { EmailCard } from '../components/EmailCard';
import { PeopleCard } from '../components/PeopleCard';
import { SecurityCard } from '../components/SecurityCard';
import { TagsCard } from '../components/TagsCard';
import { useUser } from '../lib/session';
import { PageTitle } from '../components/PageTitle';

interface Section {
  path: string;
  label: string;
  hint: string;
  icon: Icon;
  element: ReactNode;
}

function useSections(): Section[] {
  const user = useUser();
  const viewing = !!user.viewedBy;
  const sections: Section[] = [
    {
      path: 'account',
      label: 'Account',
      hint: 'Your name and signing out',
      icon: UserCircleIcon,
      element: <AccountCard />,
    },
    {
      path: 'appearance',
      label: 'Appearance',
      hint: 'How checkboxes look, and how often kind words show',
      icon: PaletteIcon,
      element: (
        <Stack spacing={2}>
          <AppearanceCard />
          <AffirmationsCard />
        </Stack>
      ),
    },
    {
      path: 'tags',
      label: 'Tags',
      hint: 'Rename or delete your tags',
      icon: TagIcon,
      element: <TagsCard />,
    },
    {
      path: 'kind-words',
      label: 'Affirmations',
      hint: 'The household’s kind phrases',
      icon: LeafIcon,
      element: <PhrasesCard />,
    },
    ...(viewing
      ? []
      : [
          {
            path: 'security',
            label: 'Security',
            hint: 'Passkeys, codes and recovery',
            icon: ShieldCheckIcon,
            element: <SecurityCard />,
          },
        ]),
    {
      path: 'archive',
      label: 'Archive',
      hint: 'Restore what you’ve archived',
      icon: ArchiveIcon,
      element: <ArchiveCard />,
    },
    ...(viewing
      ? []
      : [
          {
            path: 'household',
            label: 'Household',
            hint: 'People, invitations and your town for weather',
            icon: UsersThreeIcon,
            element: (
              <Stack spacing={2}>
                <PeopleCard />
                <WeatherPlaceCard />
              </Stack>
            ),
          },
        ]),
  ];
  if (can(user, 'server.settings')) {
    sections.push({
      path: 'server',
      label: 'Server',
      hint: 'Email and server settings',
      icon: HardDrivesIcon,
      element: <EmailCard />,
    });
  }
  return sections;
}

function SectionList({
  sections,
  current,
  compact,
}: {
  sections: Section[];
  current?: string;
  compact?: boolean;
}) {
  return (
    <List disablePadding sx={{ display: 'grid', gap: 0.5 }}>
      {sections.map(({ path, label, hint, icon: SectionIcon }) => {
        const selected = current === path;
        return (
          <ListItemButton
            key={path}
            component={Link}
            to={`/settings/${path}`}
            selected={selected}
            aria-current={selected ? 'page' : undefined}
            sx={{
              borderRadius: '12px',
              '&.Mui-selected, &.Mui-selected:hover': {
                bgcolor: 'background.paper',
              },
            }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: 'primary.main' }}>
              <SectionIcon size={22} weight={selected ? 'duotone' : 'light'} />
            </ListItemIcon>
            <ListItemText
              primary={label}
              secondary={compact ? undefined : hint}
              slotProps={{ primary: { sx: { fontWeight: 500 } } }}
            />
            {!compact && <CaretRightIcon size={18} weight="light" />}
          </ListItemButton>
        );
      })}
    </List>
  );
}

const title = (text: string, mark = true) => (
  <PageTitle mark={mark}>{text}</PageTitle>
);

/**
 * Settings, one section per address (/settings/security…). Wide screens show
 * the sections beside the chosen one; phones show the list, then a section.
 */
export function SettingsScreen() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const sections = useSections();
  const { pathname } = useLocation();
  const current = pathname.split('/')[2];

  const routes = (
    <Routes>
      {sections.map((s) => (
        <Route key={s.path} path={s.path} element={s.element} />
      ))}
      <Route
        path="*"
        element={<Navigate to={`/settings/${sections[0].path}`} replace />}
      />
    </Routes>
  );

  if (wide) {
    return (
      <Stack spacing={3}>
        {title('Settings')}
        <Stack direction="row" spacing={3} sx={{ alignItems: 'flex-start' }}>
          <Box
            component="nav"
            aria-label="Settings sections"
            sx={{ width: 200, flexShrink: 0, position: 'sticky', top: 40 }}
          >
            <SectionList sections={sections} current={current} compact />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>{routes}</Box>
        </Stack>
      </Stack>
    );
  }

  const section = sections.find((s) => s.path === current);
  if (!section) {
    return (
      <Stack spacing={3}>
        {title('Settings')}
        {current ? (
          <Navigate to="/settings" replace />
        ) : (
          <Card>
            <SectionList sections={sections} />
          </Card>
        )}
      </Stack>
    );
  }
  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', ml: -1 }}>
        <IconButton
          component={Link}
          to="/settings"
          aria-label="Back to Settings"
        >
          <ArrowLeftIcon size={22} weight="light" />
        </IconButton>
        {title(section.label, false)}
      </Stack>
      {routes}
    </Stack>
  );
}
