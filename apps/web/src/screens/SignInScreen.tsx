import { Alert, Button, Stack, TextField } from '@mui/material';
import type { SessionUser } from '@sage/shared';
import { useState } from 'react';
import { AuthLayout } from '../components/AuthLayout';
import { api } from '../lib/api';
import { useSession } from '../lib/session';
import { useSubmit } from '../lib/useForm';

export function SignInScreen() {
  const { signedIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { busy, error, onSubmit } = useSubmit(async () => {
    signedIn(
      await api<SessionUser>('/auth/sign-in', { body: { email, password } }),
    );
  });

  return (
    <AuthLayout title="Welcome back">
      <Stack component="form" spacing={2} onSubmit={onSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
          autoFocus
        />
        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </Stack>
    </AuthLayout>
  );
}
