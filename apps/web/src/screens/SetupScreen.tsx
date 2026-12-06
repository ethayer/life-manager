import { Alert, Button, Stack, TextField } from '@mui/material';
import type { SessionUser, SetupRequest } from '@sage/shared';
import { useState } from 'react';
import { AuthLayout } from '../components/AuthLayout';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useSubmit } from '../lib/useForm';

/** First run: the one-time code, then the first household and its admin. */
export function SetupScreen() {
  const { signedIn } = useSession();
  const [form, setForm] = useState({
    code: '',
    displayName: '',
    householdName: '',
    email: '',
    password: '',
  });
  const set =
    (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const { busy, error, onSubmit } = useSubmit(async () => {
    const body: SetupRequest = {
      ...form,
      householdName: form.householdName.trim() || undefined,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };
    signedIn(await api<SessionUser>('/setup', { body }));
  });

  return (
    <AuthLayout
      title="Welcome to Sage"
      intro="Let’s set up your server. You’ll be its admin and the manager of your household."
    >
      <Stack component="form" spacing={2} onSubmit={onSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Setup code"
          value={form.code}
          onChange={set('code')}
          helperText="From SETUP_CODE, or printed in the server log."
          required
          autoFocus
          slotProps={{
            htmlInput: { autoCapitalize: 'characters', spellCheck: false },
          }}
        />
        <TextField
          label="Your name"
          value={form.displayName}
          onChange={set('displayName')}
          autoComplete="name"
          required
        />
        <TextField
          label="Household name"
          value={form.householdName}
          onChange={set('householdName')}
          placeholder={
            form.displayName ? `${form.displayName}’s home` : 'Optional'
          }
        />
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
          {busy ? 'Setting up…' : 'Set up Sage'}
        </Button>
      </Stack>
    </AuthLayout>
  );
}
