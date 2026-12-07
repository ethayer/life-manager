import { Alert, Button, Stack } from '@mui/material';
import { FingerprintIcon } from '@phosphor-icons/react';
import type { TwoFactorStatus } from '@sage/shared';
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import {
  addPasskey,
  deviceCanMakePasskeys,
  passkeyCancelled,
  passkeyErrorMessage,
} from '../lib/passkeys';
import { useStepUp } from '../lib/useStepUp';

const DISMISSED = 'sage.passkeyNudge.dismissed';

/** A gentle offer to add a passkey, on devices that can make one. */
export function PasskeyNudge() {
  const [show, setShow] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { guard, dialog } = useStepUp();

  useEffect(() => {
    if (localStorage.getItem(DISMISSED)) return;
    let current = true;
    void Promise.all([
      deviceCanMakePasskeys(),
      api<TwoFactorStatus>('/auth/two-factor'),
    ]).then(([can, status]) => {
      if (current) setShow(can && status.passkeys === 0);
    });
    return () => {
      current = false;
    };
  }, []);

  const dismiss = () => {
    localStorage.setItem(DISMISSED, '1');
    setShow(false);
  };

  const add = async () => {
    setError(null);
    try {
      if (await guard(addPasskey)) setDone(true);
    } catch (err) {
      if (!passkeyCancelled(err)) setError(passkeyErrorMessage(err));
    }
  };

  if (done) {
    return (
      <Alert severity="success" onClose={() => setDone(false)}>
        Passkey added. Next time, signing in is one tap.
      </Alert>
    );
  }
  if (!show) return null;
  return (
    <Alert
      severity="info"
      icon={<FingerprintIcon size={22} weight="light" />}
      action={
        <Stack direction="row" sx={{ gap: 0.5 }}>
          <Button color="inherit" size="small" onClick={dismiss}>
            Not now
          </Button>
          <Button color="inherit" size="small" onClick={() => void add()}>
            Add a passkey
          </Button>
        </Stack>
      }
    >
      {error ?? 'Add a passkey so next time signing in is one tap.'}
      {dialog}
    </Alert>
  );
}
