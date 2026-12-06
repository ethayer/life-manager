import {
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import type { SessionUser } from '@sage/shared';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';
import { api, ApiError } from '../lib/api';
import { useSession } from '../lib/session';
import { useHashToken } from '../lib/useHashToken';

/** Opened from a sign-in email: /email-sign-in#token */
export function EmailSignInScreen() {
  const token = useHashToken();
  const navigate = useNavigate();
  const { signedIn } = useSession();
  const [error, setError] = useState<string | null>(null);
  // The token works once, so the request is made once even if the effect runs twice.
  const request = useRef<Promise<SessionUser> | null>(null);

  useEffect(() => {
    let current = true;
    request.current ??= api<SessionUser>('/auth/email-link/verify', {
      body: { token },
    });
    request.current
      .then((user) => {
        if (!current) return;
        signedIn(user);
        navigate('/', { replace: true });
      })
      .catch((err: unknown) => {
        if (current)
          setError(
            err instanceof ApiError
              ? err.message
              : 'Couldn’t reach Sage. Check your connection and try again.',
          );
      });
    return () => {
      current = false;
    };
    // Once, on arrival: re-running would only repeat the sign-in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!error) {
    return (
      <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress aria-label="Signing in" />
      </Box>
    );
  }
  return (
    <AuthLayout title="This link can’t be used">
      <Stack spacing={2}>
        <Typography color="text.secondary">{error}</Typography>
        <Button
          onClick={() => navigate('/', { replace: true })}
          sx={{ alignSelf: 'flex-start', ml: -1.5 }}
        >
          Back to sign in
        </Button>
      </Stack>
    </AuthLayout>
  );
}
