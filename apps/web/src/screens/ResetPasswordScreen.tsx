import { Alert, Button, Stack, TextField } from '@mui/material';
import type { ResetPassword, SessionUser } from '@sage/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useSubmit } from '../lib/useForm';
import { useHashToken } from '../lib/useHashToken';

/** Opened from a password reset email: /reset-password#token */
export function ResetPasswordScreen() {
  const token = useHashToken();
  const navigate = useNavigate();
  const { signedIn } = useSession();
  const [password, setPassword] = useState('');
  const { busy, error, onSubmit } = useSubmit(async () => {
    const body: ResetPassword = { token, password };
    signedIn(await api<SessionUser>('/auth/password-reset/confirm', { body }));
    navigate('/', { replace: true });
  });

  return (
    <AuthLayout
      title="Choose a new password"
      intro="You’ll be signed out everywhere else."
    >
      <Stack component="form" spacing={2} onSubmit={onSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="New password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          helperText="At least 10 characters."
          required
          autoFocus
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {busy ? 'Saving…' : 'Save and sign in'}
        </Button>
      </Stack>
    </AuthLayout>
  );
}
