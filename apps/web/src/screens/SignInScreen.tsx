import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import type { SignInChallenge, SignInResult } from '@sage/shared';
import { useState } from 'react';
import { AuthLayout } from '../components/AuthLayout';
import { SecondStep } from '../components/SecondStep';
import { api } from '../lib/api';
import { useAppConfig } from '../lib/appConfig';
import { useSession } from '../lib/session';
import { useSubmit } from '../lib/useForm';

type Mode = 'password' | 'link' | 'reset';

const copy: Record<
  Mode,
  { title: string; intro?: string; button: string; busy: string }
> = {
  password: { title: 'Welcome back', button: 'Sign in', busy: 'Signing in…' },
  link: {
    title: 'Sign in by email',
    intro: 'We’ll email you a link that signs you in. No password needed.',
    button: 'Email me a link',
    busy: 'Sending…',
  },
  reset: {
    title: 'Reset your password',
    intro: 'We’ll email you a link to choose a new one.',
    button: 'Email me a reset link',
    busy: 'Sending…',
  },
};

export function SignInScreen() {
  const { signedIn } = useSession();
  const emailEnabled = useAppConfig()?.emailEnabled ?? false;
  const [mode, setMode] = useState<Mode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<SignInChallenge | null>(null);

  const { busy, error, onSubmit } = useSubmit(async () => {
    if (mode === 'password') {
      const result = await api<SignInResult>('/auth/sign-in', {
        body: { email, password },
      });
      if (result.status === 'challenge') setChallenge(result);
      else signedIn(result.user);
      return;
    }
    await api(mode === 'link' ? '/auth/email-link' : '/auth/password-reset', {
      body: { email },
    });
    setSentTo(email);
  });

  const switchTo = (next: Mode) => {
    setMode(next);
    setSentTo(null);
  };

  if (challenge) {
    return (
      <SecondStep
        challenge={challenge}
        onSignedIn={signedIn}
        onRestart={() => {
          setChallenge(null);
          setPassword('');
        }}
      />
    );
  }

  if (sentTo) {
    return (
      <AuthLayout title="Check your email">
        <Stack spacing={2}>
          <Typography color="text.secondary">
            If there’s a Sage account for {sentTo}, an email is on its way. The
            link works once.
          </Typography>
          <Button
            onClick={() => switchTo('password')}
            sx={{ alignSelf: 'flex-start', ml: -1.5 }}
          >
            Back to sign in
          </Button>
        </Stack>
      </AuthLayout>
    );
  }

  const text = copy[mode];
  return (
    <AuthLayout title={text.title} intro={text.intro}>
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
        {mode === 'password' && (
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        )}
        <Button type="submit" variant="contained" size="large" disabled={busy}>
          {busy ? text.busy : text.button}
        </Button>
        {emailEnabled && (
          <Stack
            direction="row"
            sx={{ justifyContent: 'space-between', flexWrap: 'wrap', mx: -1.5 }}
          >
            {mode === 'password' ? (
              <>
                <Button onClick={() => switchTo('link')}>
                  Email me a sign-in link
                </Button>
                <Button onClick={() => switchTo('reset')}>
                  Forgot password?
                </Button>
              </>
            ) : (
              <Button onClick={() => switchTo('password')}>
                Sign in with a password
              </Button>
            )}
          </Stack>
        )}
      </Stack>
    </AuthLayout>
  );
}
