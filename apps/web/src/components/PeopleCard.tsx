import {
  Alert,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  DeviceMobileSlashIcon,
  EyeIcon,
  HouseLineIcon,
  UserPlusIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  can,
  canResetTwoFactor,
  canViewAs,
  displayRole,
  type HouseholdMember,
  type InviteKind,
  type InviteView,
} from '@sage/shared';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useSession, useUser } from '../lib/session';
import { InviteDialog } from './InviteDialog';
import { PersonAvatar } from './PersonAvatar';
import { useStepUp } from '../lib/useStepUp';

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
  const { guard, dialog: stepUpDialog } = useStepUp();
  const [resetting, setResetting] = useState<HouseholdMember | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { reload } = useSession();
  const navigate = useNavigate();

  /** See the app as they do, read-only, after confirming it's you. */
  const viewAs = async (m: HouseholdMember) => {
    try {
      const done = await guard(() =>
        api(`/household/members/${m.id}/view-as`, { method: 'POST' }),
      );
      if (done === null) return;
      navigate('/');
      await reload();
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Couldn’t reach Sage.');
    }
  };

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

  const resetTwoFactor = async (m: HouseholdMember) => {
    setResetting(null);
    try {
      const done = await guard(() =>
        api(`/household/members/${m.id}/reset-two-factor`, { method: 'POST' }),
      );
      if (done === null) return;
      setNotice(
        `Removed ${m.displayName}’s authenticator. They can sign in with an email code, or set up a new one.`,
      );
      refresh();
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Couldn’t reach Sage.');
    }
  };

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
        {notice && (
          <Alert severity="info" sx={{ mt: 2 }} onClose={() => setNotice(null)}>
            {notice}
          </Alert>
        )}
        <List disablePadding sx={{ mt: 1 }}>
          {members.map((m) => (
            <ListItem key={m.id} disableGutters sx={{ gap: 1 }}>
              <ListItemAvatar>
                <PersonAvatar name={m.displayName} />
              </ListItemAvatar>
              <ListItemText primary={m.displayName} secondary={m.email} />
              {canViewAs(user, { ...m, householdId: user.householdId }) && (
                <Tooltip title={`View as ${m.displayName} (read-only)`}>
                  <IconButton
                    aria-label={`View as ${m.displayName}`}
                    onClick={() => void viewAs(m)}
                  >
                    <EyeIcon size={18} weight="light" />
                  </IconButton>
                </Tooltip>
              )}
              {m.totpEnabled &&
                canResetTwoFactor(user, {
                  ...m,
                  householdId: user.householdId,
                }) && (
                  <Tooltip title="Reset two-factor (lost phone)">
                    <IconButton
                      aria-label={`Reset two-factor for ${m.displayName}`}
                      onClick={() => setResetting(m)}
                    >
                      <DeviceMobileSlashIcon size={18} weight="light" />
                    </IconButton>
                  </Tooltip>
                )}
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
            sx={{ mt: 2, ml: -1.5, gap: 1, flexWrap: 'wrap' }}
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
      <Dialog open={!!resetting} onClose={() => setResetting(null)}>
        <DialogTitle>Reset {resetting?.displayName}’s two-factor?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            This removes their authenticator app and recovery codes, for when
            they’ve lost their phone. They’ll sign in with an email code or set
            up a new authenticator. We’ll email them to say you did it.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setResetting(null)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => resetting && void resetTwoFactor(resetting)}
          >
            Reset
          </Button>
        </DialogActions>
      </Dialog>
      {stepUpDialog}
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
