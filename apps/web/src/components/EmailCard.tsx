import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Typography,
} from '@mui/material';
import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useAppConfig } from '../lib/appConfig';
import { useUser } from '../lib/session';
import { SettingRow } from './SettingRow';

/** Admins only: whether the server can send email, and a test button. */
export function EmailCard() {
  const user = useUser();
  const config = useAppConfig();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  const test = async () => {
    setBusy(true);
    setResult(null);
    try {
      await api('/server/email/test', { method: 'POST' });
      setResult({ ok: true, message: `Sent a test email to ${user.email}.` });
    } catch (err) {
      setResult({
        ok: false,
        message: err instanceof ApiError ? err.message : 'Couldn’t reach Sage.',
      });
    } finally {
      setBusy(false);
    }
  };

  if (!config) return null;
  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2">
          Server
        </Typography>
        <Box sx={{ mt: 3 }}>
          <SettingRow
            icon={EnvelopeSimpleIcon}
            title="Outgoing email"
            description={
              config.emailEnabled
                ? 'Sage can send sign-in links, codes, password resets and invitations.'
                : 'Add SMTP_HOST, the other SMTP settings and PUBLIC_URL to the Docker env, then restart.'
            }
            status={
              config.emailEnabled ? { label: 'On', on: true } : { label: 'Off' }
            }
            actions={
              config.emailEnabled && (
                <Button onClick={() => void test()} disabled={busy}>
                  {busy ? 'Sending…' : 'Send a test email'}
                </Button>
              )
            }
          >
            {result && (
              <Alert severity={result.ok ? 'success' : 'error'} sx={{ mt: 1 }}>
                {result.message}
              </Alert>
            )}
          </SettingRow>
        </Box>
      </CardContent>
    </Card>
  );
}
