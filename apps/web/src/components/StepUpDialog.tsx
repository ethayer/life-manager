import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  type SecondFactor,
  type StepUpRequest,
  type TwoFactorStatus,
} from '@sage/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../lib/api';
import {
  passkeyCancelled,
  passkeyErrorMessage,
  passkeyStepUp,
} from '../lib/passkeys';
import { useSubmit } from '../lib/useForm';

const labels: Partial<Record<SecondFactor, { field: string; other: string }>> =
  {
    passkey: { field: '', other: 'Use my passkey' },
    totp: { field: 'Authenticator code', other: 'Use my authenticator app' },
    email: { field: 'Code from your email', other: 'Email me a code' },
    recovery: { field: 'Recovery code', other: 'Use a recovery code' },
    password: { field: 'Password', other: 'Use my password' },
  };

/** Asks for a second step before a sensitive change, then lets it go ahead. */
export function StepUpDialog({
  onConfirmed,
  onCancel,
}: {
  onConfirmed: () => void;
  onCancel: () => void;
}) {
  const [methods, setMethods] = useState<SecondFactor[]>([]);
  const [method, setMethod] = useState<SecondFactor | null>(null);
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const emailed = useRef(false);

  useEffect(() => {
    void api<TwoFactorStatus>('/auth/two-factor').then((s) => {
      setMethods(s.stepUpMethods);
      setMethod(s.stepUpMethods[0] ?? null);
    });
  }, []);

  const sendEmail = useCallback(async () => {
    try {
      await api('/auth/step-up/email-code', { method: 'POST' });
      setNotice('We emailed you a code. It works for 10 minutes.');
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : 'Couldn’t reach Sage.');
    }
  }, []);

  useEffect(() => {
    if (method !== 'email' || emailed.current) return;
    emailed.current = true;
    void sendEmail();
  }, [method, sendEmail]);

  const { busy, error, onSubmit } = useSubmit(async () => {
    if (!method) return;
    if (method === 'passkey') {
      try {
        await passkeyStepUp();
      } catch (err) {
        if (passkeyCancelled(err)) return;
        if (err instanceof ApiError) throw err;
        throw new ApiError(400, passkeyErrorMessage(err));
      }
      onConfirmed();
      return;
    }
    const body: StepUpRequest = { method, code };
    await api('/auth/step-up', { body });
    onConfirmed();
  });

  const text = method ? labels[method] : undefined;
  return (
    <Dialog open onClose={onCancel} fullWidth maxWidth="xs">
      <form onSubmit={onSubmit}>
        <DialogTitle>Confirm it’s you</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography color="text.secondary">
              This change needs a quick check that it’s you. You won’t be asked
              again for 10 minutes.
            </Typography>
            {error && <Alert severity="error">{error}</Alert>}
            {!error && notice && method === 'email' && (
              <Alert severity="info">{notice}</Alert>
            )}
            {text && method !== 'passkey' && (
              <TextField
                key={method}
                label={text.field}
                type={method === 'password' ? 'password' : 'text'}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoComplete={
                  method === 'password' ? 'current-password' : 'one-time-code'
                }
                required
                autoFocus
              />
            )}
            <Stack sx={{ alignItems: 'flex-start', mx: -1.5 }}>
              {method === 'email' && (
                <Button onClick={() => void sendEmail()}>
                  Send a new code
                </Button>
              )}
              {methods
                .filter((m) => m !== method && labels[m])
                .map((m) => (
                  <Button
                    key={m}
                    onClick={() => {
                      setMethod(m);
                      setCode('');
                    }}
                  >
                    {labels[m]!.other}
                  </Button>
                ))}
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy || !method}>
            {busy
              ? 'Checking…'
              : method === 'passkey'
                ? 'Use my passkey'
                : 'Confirm'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
