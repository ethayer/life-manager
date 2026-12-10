import { Button, Card, CardContent, Stack, Typography } from '@mui/material';
import { EyeSlashIcon, SignOutIcon } from '@phosphor-icons/react';
import { displayRole } from '@sage/shared';
import { useSession, useUser } from '../lib/session';
import { PersonAvatar } from './PersonAvatar';

/** Who you are, and signing out. */
export function AccountCard() {
  const user = useUser();
  const { signOut, stopViewing } = useSession();
  return (
    <Card>
      <CardContent>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <PersonAvatar name={user.displayName} size={56} />
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Typography variant="h3" component="h2">
              {user.displayName}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {user.email}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {displayRole(user)} · {user.householdName}
            </Typography>
          </Stack>
        </Stack>
        {user.viewedBy ? (
          <Button
            onClick={() => void stopViewing()}
            startIcon={<EyeSlashIcon size={20} weight="light" />}
            sx={{ mt: 2, ml: -1.5 }}
          >
            Back to my view
          </Button>
        ) : (
          <Button
            onClick={() => void signOut()}
            startIcon={<SignOutIcon size={20} weight="light" />}
            sx={{ mt: 2, ml: -1.5 }}
          >
            Sign out
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
