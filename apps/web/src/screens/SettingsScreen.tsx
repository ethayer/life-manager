import { Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { SignOutIcon } from '@phosphor-icons/react';
import { can, displayRole } from '@sage/shared';
import { EmailCard } from '../components/EmailCard';
import { PeopleCard } from '../components/PeopleCard';
import { SecurityCard } from '../components/SecurityCard';
import { useSession, useUser } from '../lib/session';
import { desktopTypeOverrides } from '../theme';

export function SettingsScreen() {
  const user = useUser();
  const { signOut } = useSession();
  return (
    <Stack spacing={3}>
      <Typography
        variant="h2"
        sx={{ fontSize: desktopTypeOverrides.pageTitle }}
      >
        Settings
      </Typography>
      <Card>
        <CardContent>
          <Stack spacing={0.5}>
            <Typography variant="subtitle1">{user.displayName}</Typography>
            <Typography variant="body2" color="text.secondary">
              {user.email} · {displayRole(user)} · {user.householdName}
            </Typography>
          </Stack>
          <Button
            onClick={() => void signOut()}
            startIcon={<SignOutIcon size={20} weight="light" />}
            sx={{ mt: 2, ml: -1.5 }}
          >
            Sign out
          </Button>
        </CardContent>
      </Card>
      <SecurityCard />
      <PeopleCard />
      {can(user, 'server.settings') && <EmailCard />}
    </Stack>
  );
}
