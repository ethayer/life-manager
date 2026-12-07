import {
  Alert,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  DeviceMobileIcon,
  EnvelopeSimpleIcon,
  KeyIcon,
} from '@phosphor-icons/react';
import type { RecoveryCodes, TotpSetup, TwoFactorStatus } from '@sage/shared';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useSubmit } from '../lib/useForm';
import { PasskeysSection } from './PasskeysSection';
import { RecoveryCodesView } from './RecoveryCodesView';
import { SettingRow } from './SettingRow';
import { useStepUp } from '../lib/useStepUp';
import { TotpQr } from './TotpQr';

/** Adding an authenticator: scan, confirm with a code, save recovery codes. */
function TotpDialog({
  setup,
  onClose,
}: {
  setup: TotpSetup;
  onClose: () => void;
}) {
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  const { busy, error, onSubmit } = useSubmit(async () => {
    const res = await api<RecoveryCodes>('/auth/two-factor/totp/confirm', {
      body: { code },
    });
    setCodes(res.codes);
  });

  return (
    <Dialog open onClose={codes ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle>
        {codes ? 'Save your recovery codes' : 'Set up an authenticator app'}
      </DialogTitle>
      <DialogContent>
        {codes ? (
          <RecoveryCodesView codes={codes} onDone={onClose} />
        ) : (
          <Stack component="form" spacing={2} onSubmit={onSubmit}>
            <Typography color="text.secondary">
              Scan this with an authenticator app, such as 1Password or Google
              Authenticator, then type the code it shows.
            </Typography>
            <TotpQr setup={setup} />
            {error && <Alert severity="error">{error}</Alert>}
            <TextField
              label="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="one-time-code"
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              required
              autoFocus
            />
            <Stack direction="row" sx={{ justifyContent: 'flex-end', gap: 1 }}>
              <Button onClick={onClose}>Cancel</Button>
              <Button type="submit" variant="contained" disabled={busy}>
                {busy ? 'Checking…' : 'Turn on'}
              </Button>
            </Stack>
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Your second sign-in steps: email codes, an authenticator, recovery codes. */
export function SecurityCard() {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [setup, setSetup] = useState<TotpSetup | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { guard, dialog } = useStepUp();

  const refresh = useCallback(() => {
    void api<TwoFactorStatus>('/auth/two-factor').then(setStatus);
  }, []);
  useEffect(refresh, [refresh]);

  const run = async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Couldn’t reach Sage.');
    }
  };

  const startTotp = () =>
    run(async () => {
      const s = await guard(() =>
        api<TotpSetup>('/auth/two-factor/totp', { method: 'POST' }),
      );
      if (s) setSetup(s);
    });
  const turnOffTotp = () =>
    run(async () => {
      await guard(() => api('/auth/two-factor/totp', { method: 'DELETE' }));
      refresh();
    });
  const newCodes = () =>
    run(async () => {
      const res = await guard(() =>
        api<RecoveryCodes>('/auth/two-factor/recovery-codes', {
          method: 'POST',
        }),
      );
      if (res) setCodes(res.codes);
    });

  if (!status) return null;
  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2">
          Security
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Sage asks for two things when you sign in: your password or an email
          link, and a code. A passkey counts as both.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        {!status.totpEnabled && !status.emailAvailable && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            This server can’t send email, so you’ll need an authenticator app to
            sign in next time.
          </Alert>
        )}

        <Stack divider={<Divider flexItem />} spacing={2.5} sx={{ mt: 3 }}>
          <PasskeysSection onChange={refresh} />

          <SettingRow
            icon={DeviceMobileIcon}
            title="Authenticator app"
            description={
              status.totpEnabled
                ? 'Sage asks for a code from your app after your password.'
                : 'A code from an app like 1Password. Works without email.'
            }
            status={
              status.totpEnabled ? { label: 'On', on: true } : { label: 'Off' }
            }
            actions={
              <>
                <Button onClick={() => void startTotp()}>
                  {status.totpEnabled ? 'Move to a new phone' : 'Set up'}
                </Button>
                {status.totpEnabled &&
                  (status.emailAvailable || status.passkeys > 0) && (
                    <Button color="error" onClick={() => void turnOffTotp()}>
                      Turn off
                    </Button>
                  )}
              </>
            }
          />

          <SettingRow
            icon={EnvelopeSimpleIcon}
            title="Email codes"
            description={
              status.emailAvailable
                ? 'After your password, Sage can email you a code.'
                : 'This server can’t send email.'
            }
            status={
              status.emailAvailable
                ? { label: 'On', on: true }
                : { label: 'Unavailable' }
            }
          />

          <SettingRow
            icon={KeyIcon}
            title="Recovery codes"
            description={
              status.recoveryCodesLeft
                ? 'Each one signs you in once if you lose your phone.'
                : 'You get them when you set up an authenticator.'
            }
            status={
              status.recoveryCodesLeft
                ? { label: `${status.recoveryCodesLeft} left` }
                : undefined
            }
            actions={
              status.totpEnabled && (
                <Button onClick={() => void newCodes()}>Make new codes</Button>
              )
            }
          />
        </Stack>
      </CardContent>

      {setup && (
        <TotpDialog
          setup={setup}
          onClose={() => {
            setSetup(null);
            refresh();
          }}
        />
      )}
      {codes && (
        <Dialog open fullWidth maxWidth="xs">
          <DialogTitle>Your new recovery codes</DialogTitle>
          <DialogContent>
            <RecoveryCodesView
              codes={codes}
              onDone={() => {
                setCodes(null);
                refresh();
              }}
            />
          </DialogContent>
        </Dialog>
      )}
      {dialog}
    </Card>
  );
}
