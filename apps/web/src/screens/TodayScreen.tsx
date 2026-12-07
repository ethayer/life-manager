import {
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  Typography,
} from '@mui/material';
import { LeafIcon, PlantIcon, PlusIcon } from '@phosphor-icons/react';
import type { DailyAffirmation } from '@sage/shared';
import { useEffect, useState } from 'react';
import { PasskeyNudge } from '../components/PasskeyNudge';
import { api } from '../lib/api';
import { greetingFor } from '../lib/greeting';
import { useUser } from '../lib/session';
import { useServerEvents } from '../lib/useServerEvents';
import { desktopTypeOverrides } from '../theme';
import { sage } from '../theme/tokens';

const FALLBACK = 'You don’t have to do everything today.';

function todayLabel(timeZone: string) {
  try {
    return new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      timeZone,
    });
  } catch {
    return new Date().toLocaleDateString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  }
}

export function TodayScreen() {
  const user = useUser();
  const connection = useServerEvents();
  const [affirmation, setAffirmation] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    api<DailyAffirmation>('/affirmations/today')
      .then((a) => current && setAffirmation(a.text ?? FALLBACK))
      .catch(() => current && setAffirmation(FALLBACK));
    return () => {
      current = false;
    };
  }, []);

  const firstName = user.displayName.split(/\s+/)[0];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography
          variant="h1"
          sx={{ fontSize: desktopTypeOverrides.greeting }}
        >
          {greetingFor()}, {firstName}
        </Typography>
        <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: 'center' }}>
          <Typography color="text.secondary">
            {todayLabel(user.timezone)}
          </Typography>
          {connection === 'offline' && (
            <Stack
              direction="row"
              spacing={0.75}
              role="status"
              sx={{ alignItems: 'center', color: 'text.secondary' }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: sage.cream,
                }}
              />
              <Typography variant="body2">Reconnecting</Typography>
            </Stack>
          )}
        </Stack>
      </Box>

      <PasskeyNudge />

      <Card sx={{ bgcolor: sage.creamTint, color: sage.ink }}>
        <CardContent
          sx={{
            display: 'flex',
            gap: 1.5,
            alignItems: 'center',
            minHeight: 64,
          }}
        >
          <LeafIcon size={24} weight="duotone" color={sage.creamText} />
          <Typography
            sx={{
              fontFamily: (t) => t.typography.h1.fontFamily,
              fontSize: '1.125rem',
            }}
          >
            {affirmation ?? ' '}
          </Typography>
        </CardContent>
      </Card>

      <Stack spacing={1.5}>
        <Typography variant="h3" component="h2">
          Your day
        </Typography>
        <Card>
          <CardContent sx={{ py: 6, textAlign: 'center' }}>
            <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  bgcolor: 'background.default',
                  color: 'primary.main',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <PlantIcon size={28} weight="duotone" />
              </Box>
              <Typography variant="subtitle1">Nothing planned yet</Typography>
              <Typography color="text.secondary" sx={{ maxWidth: 360 }}>
                That’s a peaceful start. Add one small thing when you’re ready.
              </Typography>
              <Button
                variant="contained"
                startIcon={<PlusIcon size={20} weight="light" />}
                sx={{ mt: 1 }}
              >
                Add your first task
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Stack>
    </Stack>
  );
}
