import { Alert, Button, Card, CardContent, Typography } from '@mui/material';
import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useAppConfig } from '../lib/appConfig';
import { useUser } from '../lib/session';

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
          Email
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {config.emailEnabled
            ? 'Sage can send sign-in links, password resets and invitations.'
            : 'Email is off. Add SMTP_HOST, the other SMTP settings and PUBLIC_URL to the Docker env, then restart.'}
        </Typography>
        {result && (
          <Alert severity={result.ok ? 'success' : 'error'} sx={{ mt: 2 }}>
            {result.message}
          </Alert>
        )}
        {config.emailEnabled && (
          <Button
            onClick={() => void test()}
            disabled={busy}
            startIcon={<EnvelopeSimpleIcon size={20} weight="light" />}
            sx={{ mt: 2, ml: -1.5 }}
          >
            {busy ? 'Sending…' : 'Send a test email'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
