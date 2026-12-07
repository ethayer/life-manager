import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import type {
  ChallengeVerify,
  SecondFactor,
  SessionUser,
  SignInChallenge,
  SignInResult,
  TotpSetup,
} from '@sage/shared';
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import {
  passkeyCancelled,
  passkeyErrorMessage,
  passkeySecondStep,
} from '../lib/passkeys';
import { useSubmit } from '../lib/useForm';
import { AuthLayout } from './AuthLayout';
import { RecoveryCodesView } from './RecoveryCodesView';
import { TotpQr } from './TotpQr';

const copy: Record<
  SecondFactor,
  { title: string; field: string; other: string }
> = {
  totp: {
    title: 'Enter your authenticator code',
    field: '6-digit code',
    other: 'Use my authenticator app',
  },
  email: {
    title: 'Check your email',
    field: '6-digit code',
    other: 'Email me a code',
  },
  password: {
    title: 'Enter your password',
    field: 'Password',
    other: 'Use my password',
  },
  recovery: {
    title: 'Use a recovery code',
    field: 'Recovery code',
    other: 'Use a recovery code',
  },
  totpSetup: {
    title: 'Set up an authenticator app',
    field: '6-digit code',
    other: 'Set up an authenticator app',
  },
  passkey: {
    title: 'Use your passkey',
    field: '',
    other: 'Use my passkey',
  },
};

/**
 * The second sign-in step. Sage always asks for two different things,
 * so after a password it asks for a code, and after an email link it asks
 * for the password or a code.
 */
export function SecondStep({
  challenge,
  onSignedIn,
  onRestart,
}: {
  challenge: SignInChallenge;
  onSignedIn: (user: SessionUser) => void;
  onRestart: () => void;
}) {
  const [method, setMethod] = useState<SecondFactor>(challenge.methods[0]);
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [saved, setSaved] = useState<{
    user: SessionUser;
    codes: string[];
  } | null>(null);
  // Email codes and new keys are made once per challenge, even in StrictMode.
  const started = useRef(new Set<SecondFactor>());

  const fail = (err: unknown) => {
    if (err instanceof ApiError && err.status === 410) setExpired(true);
    setNotice(
      err instanceof ApiError
        ? err.message
        : 'Couldn’t reach Sage. Check your connection and try again.',
    );
  };

  const sendEmailCode = async () => {
    setNotice(null);
    try {
      await api('/auth/challenge/email-code', {
        body: { token: challenge.token },
      });
      setNotice(`We sent a code to ${challenge.emailHint}.`);
    } catch (err) {
      fail(err);
    }
  };

  useEffect(() => {
    if (started.current.has(method)) return;
    started.current.add(method);
    const body = { token: challenge.token };
    if (method === 'email') {
      api('/auth/challenge/email-code', { body })
        .then(() => setNotice(`We sent a code to ${challenge.emailHint}.`))
        .catch(fail);
    }
    if (method === 'totpSetup') {
      api<TotpSetup>('/auth/challenge/totp-setup', { body })
        .then(setSetup)
        .catch(fail);
    }
    // Runs when the method changes; `fail` only sets state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method]);

  const { busy, error, onSubmit } = useSubmit(async () => {
    const body: ChallengeVerify = { token: challenge.token, method, code };
    try {
      let result: SignInResult;
      if (method === 'passkey') {
        try {
          result = await passkeySecondStep(challenge.token);
        } catch (err) {
          if (passkeyCancelled(err)) return;
          if (err instanceof ApiError) throw err;
          throw new ApiError(400, passkeyErrorMessage(err));
        }
      } else {
        result = await api<SignInResult>('/auth/challenge/verify', { body });
      }
      if (result.status !== 'signedIn') return;
      if (result.recoveryCodes) {
        setSaved({ user: result.user, codes: result.recoveryCodes });
      } else {
        onSignedIn(result.user);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 410) setExpired(true);
      throw err;
    }
  });

  const choose = (next: SecondFactor) => {
    setMethod(next);
    setCode('');
    setNotice(null);
  };

  if (saved) {
    return (
      <AuthLayout title="Save your recovery codes">
        <RecoveryCodesView
          codes={saved.codes}
          onDone={() => onSignedIn(saved.user)}
          doneLabel="I’ve saved them, continue"
        />
      </AuthLayout>
    );
  }

  if (expired) {
    return (
      <AuthLayout title="Let’s start again">
        <Stack spacing={2}>
          <Typography color="text.secondary">
            {error ?? notice ?? 'This sign-in took too long.'}
          </Typography>
          <Button variant="contained" size="large" onClick={onRestart}>
            Back to sign in
          </Button>
        </Stack>
      </AuthLayout>
    );
  }

  const text = copy[method];
  const others = challenge.methods.filter((m) => m !== method);
  const isCode = method !== 'password' && method !== 'recovery';
  const intro =
    method === 'passkey'
      ? 'Use the passkey on this device or your phone.'
      : method === 'totpSetup'
        ? 'Sage asks for two things each time you sign in. Scan this with an authenticator app, such as 1Password or Google Authenticator, then type the code it shows.'
        : method === 'totp'
          ? 'Open your authenticator app and type the code for Sage.'
          : method === 'email'
            ? `We’ll email a code to ${challenge.emailHint}. It works for 10 minutes.`
            : method === 'password'
              ? 'You opened the email link. Your password is the second step.'
              : 'Each recovery code works once.';

  return (
    <AuthLayout title={text.title} intro={intro}>
      <Stack component="form" spacing={2} onSubmit={onSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        {!error && notice && <Alert severity="info">{notice}</Alert>}
        {method === 'totpSetup' && setup && <TotpQr setup={setup} />}
        {method !== 'passkey' && (
          <TextField
            key={method}
            label={text.field}
            type={method === 'password' ? 'password' : 'text'}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete={
              method === 'password' ? 'current-password' : 'one-time-code'
            }
            slotProps={{
              htmlInput: isCode
                ? { inputMode: 'numeric', pattern: '[0-9 ]*', maxLength: 7 }
                : undefined,
            }}
            required
            autoFocus
          />
        )}
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={busy}
          autoFocus={method === 'passkey'}
        >
          {busy
            ? 'Checking…'
            : method === 'passkey'
              ? 'Use my passkey'
              : 'Continue'}
        </Button>
        <Stack sx={{ alignItems: 'flex-start', mx: -1.5 }}>
          {method === 'email' && (
            <Button onClick={() => void sendEmailCode()}>
              Send a new code
            </Button>
          )}
          {others.map((m) => (
            <Button key={m} onClick={() => choose(m)}>
              {copy[m].other}
            </Button>
          ))}
          <Button onClick={onRestart}>Start over</Button>
        </Stack>
      </Stack>
    </AuthLayout>
  );
}
