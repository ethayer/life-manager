import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { AcceptInvite, InvitePreview, SessionUser } from '@sage/shared';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { api, ApiError } from '../lib/api';
import { useSession } from '../lib/session';
import { useSubmit } from '../lib/useForm';

type Loaded =
  | { status: 'loading' }
  | { status: 'ready'; invite: InvitePreview }
  | { status: 'error'; message: string };

/** Opened from an invitation link: /invite/:token */
export function JoinScreen() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { signedIn } = useSession();
  const [loaded, setLoaded] = useState<Loaded>({ status: 'loading' });
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    householdName: '',
  });

  useEffect(() => {
    let current = true;
    api<InvitePreview>(`/invites/accept/${encodeURIComponent(token)}`)
      .then((invite) => {
        if (!current) return;
        setLoaded({ status: 'ready', invite });
        setForm((f) => ({
          ...f,
          displayName: invite.displayName ?? '',
          email: invite.email ?? '',
        }));
      })
      .catch((err: unknown) => {
        if (!current) return;
        setLoaded({
          status: 'error',
          message:
            err instanceof ApiError
              ? err.message
              : 'Couldn’t reach Sage. Check your connection and try again.',
        });
      });
    return () => {
      current = false;
    };
  }, [token]);

  const set =
    (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const { busy, error, onSubmit } = useSubmit(async () => {
    const body: AcceptInvite = {
      ...form,
      householdName: form.householdName.trim() || undefined,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
    signedIn(
      await api<SessionUser>(`/invites/accept/${encodeURIComponent(token)}`, {
        body,
      }),
    );
    navigate('/', { replace: true });
  });

  if (loaded.status === 'loading') {
    return (
      <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress aria-label="Loading" />
      </Box>
    );
  }

  if (loaded.status === 'error') {
    return (
      <AuthLayout title="This link can’t be used">
        <Stack spacing={2}>
          <Typography color="text.secondary">{loaded.message}</Typography>
          <Typography color="text.secondary">
            Ask whoever sent it for a fresh invitation.
          </Typography>
        </Stack>
      </AuthLayout>
    );
  }

  const { invite } = loaded;
  const newHousehold = invite.kind === 'household';
  return (
    <AuthLayout
      title="Join Sage"
      intro={
        newHousehold
          ? `${invite.invitedByName} invited you to start your own household on Sage.`
          : `${invite.invitedByName} invited you to join ${invite.householdName}.`
      }
    >
      <Stack component="form" spacing={2} onSubmit={onSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Your name"
          value={form.displayName}
          onChange={set('displayName')}
          autoComplete="name"
          required
          autoFocus
        />
        {newHousehold && (
          <TextField
            label="Household name"
            value={form.householdName}
            onChange={set('householdName')}
            placeholder={
              form.displayName ? `${form.displayName}’s home` : 'Optional'
            }
          />
        )}
        <TextField
          label="Email"
          type="email"
          value={form.email}
          onChange={set('email')}
          autoComplete="email"
          required
        />
        <TextField
          label="Password"
          type="password"
          value={form.password}
          onChange={set('password')}
          autoComplete="new-password"
          helperText="At least 10 characters."
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {busy ? 'Joining…' : 'Join'}
        </Button>
      </Stack>
    </AuthLayout>
  );
}
