import {
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { HouseLineIcon, UserPlusIcon, XIcon } from '@phosphor-icons/react';
import {
  can,
  displayRole,
  type HouseholdMember,
  type InviteKind,
  type InviteView,
} from '@sage/shared';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useUser } from '../lib/session';
import { InviteDialog } from './InviteDialog';

const until = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

/** Who's in the household, open invitations, and buttons to invite. */
export function PeopleCard() {
  const user = useUser();
  const canInvite = can(user, 'household.members');
  const canAddHousehold = can(user, 'server.households');
  const [members, setMembers] = useState<HouseholdMember[]>([]);
  const [invites, setInvites] = useState<InviteView[]>([]);
  const [dialog, setDialog] = useState<InviteKind | null>(null);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let current = true;
    void Promise.all([
      api<HouseholdMember[]>('/household/members'),
      api<InviteView[]>('/invites'),
    ]).then(([m, i]) => {
      if (!current) return;
      setMembers(m);
      setInvites(i);
    });
    return () => {
      current = false;
    };
  }, [version]);

  const withdraw = async (id: string) => {
    await api(`/invites/${id}`, { method: 'DELETE' });
    refresh();
  };

  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2">
          People
        </Typography>
        <List dense disablePadding sx={{ mt: 1 }}>
          {members.map((m) => (
            <ListItem key={m.id} disableGutters>
              <ListItemText primary={m.displayName} secondary={m.email} />
              <Chip size="small" label={displayRole(m)} />
            </ListItem>
          ))}
        </List>

        {invites.length > 0 && (
          <>
            <Typography variant="subtitle1" sx={{ mt: 2 }}>
              Waiting to join
            </Typography>
            <List dense disablePadding>
              {invites.map((i) => (
                <ListItem
                  key={i.id}
                  disableGutters
                  secondaryAction={
                    <Tooltip title="Withdraw invitation">
                      <IconButton
                        edge="end"
                        aria-label="Withdraw invitation"
                        onClick={() => void withdraw(i.id)}
                      >
                        <XIcon size={18} weight="light" />
                      </IconButton>
                    </Tooltip>
                  }
                >
                  <ListItemText
                    primary={
                      i.displayName ??
                      i.email ??
                      (i.kind === 'household' ? 'New household' : 'Invitation')
                    }
                    secondary={`${i.kind === 'household' ? 'New household' : i.householdRole === 'manager' ? 'Manager' : 'Member'} · link works until ${until(i.expiresAt)}`}
                  />
                </ListItem>
              ))}
            </List>
          </>
        )}

        {(canInvite || canAddHousehold) && (
          <Stack
            direction="row"
            spacing={1}
            sx={{ mt: 2, ml: -1.5, flexWrap: 'wrap' }}
          >
            {canInvite && (
              <Button
                startIcon={<UserPlusIcon size={20} weight="light" />}
                onClick={() => setDialog('member')}
              >
                Invite someone
              </Button>
            )}
            {canAddHousehold && (
              <Button
                startIcon={<HouseLineIcon size={20} weight="light" />}
                onClick={() => setDialog('household')}
              >
                Invite a new household
              </Button>
            )}
          </Stack>
        )}
      </CardContent>
      <InviteDialog
        open={dialog !== null}
        kind={dialog ?? 'member'}
        householdName={user.householdName}
        onClose={() => setDialog(null)}
        onCreated={refresh}
      />
    </Card>
  );
}
