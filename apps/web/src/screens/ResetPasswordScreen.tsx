import { Alert, Button, Stack, TextField } from '@mui/material';
import type {
  ResetPassword,
  SignInChallenge,
  SignInResult,
} from '@sage/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { SecondStep } from '../components/SecondStep';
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
  const [challenge, setChallenge] = useState<SignInChallenge | null>(null);
  const { busy, error, onSubmit } = useSubmit(async () => {
    const body: ResetPassword = { token, password };
    const result = await api<SignInResult>('/auth/password-reset/confirm', {
      body,
    });
    if (result.status === 'challenge') {
      setChallenge(result);
      return;
    }
    signedIn(result.user);
    navigate('/', { replace: true });
  });

  if (challenge) {
    return (
      <SecondStep
        challenge={challenge}
        onSignedIn={(user) => {
          signedIn(user);
          navigate('/', { replace: true });
        }}
        onRestart={() => navigate('/', { replace: true })}
      />
    );
  }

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
