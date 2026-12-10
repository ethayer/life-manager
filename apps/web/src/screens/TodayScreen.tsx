import { Box, Stack, Typography } from '@mui/material';
import { LeafIcon } from '@phosphor-icons/react';
import type { DailyAffirmation } from '@sage/shared';
import { useEffect, useState } from 'react';
import { PasskeyNudge } from '../components/PasskeyNudge';
import { TodayLists } from '../components/TodayLists';
import { api } from '../lib/api';
import { greetingFor } from '../lib/greeting';
import { useUser } from '../lib/session';
import { useDevice } from '../lib/device';
import { affirmationShadow, sage } from '../theme/tokens';
import { PageTitle } from '../components/PageTitle';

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
  const { connection } = useDevice();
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
        <PageTitle>
          {greetingFor()}, {firstName}
        </PageTitle>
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

      {/* On phones a full-bleed banner: the background reaches the screen's
          edges (the shell sets the container) while its content keeps the
          page column. From tablet width up it is a regular rounded card. */}
      <Box
        sx={{
          // Shifted with left/width, not margins: Stack resets its children's
          // margins.
          position: 'relative',
          left: { xs: 'calc(50% - 50cqw)', sm: 0 },
          width: { xs: '100cqw', sm: '100%' },
          px: { xs: 'calc(50cqw - 50%)', sm: 2 },
          borderRadius: { xs: 0, sm: '20px' },
          py: 2,
          minHeight: 64,
          display: 'flex',
          gap: 1.5,
          alignItems: 'center',
          bgcolor: sage.creamTint,
          color: sage.ink,
          boxShadow: affirmationShadow,
        }}
      >
        <LeafIcon size={24} weight="duotone" color={sage.creamText} />
        <Typography
          sx={{
            fontFamily: (t) => t.typography.h1.fontFamily,
            fontSize: '1.125rem',
          }}
        >
          {affirmation ?? ' '}
        </Typography>
      </Box>

      <TodayLists />
    </Stack>
  );
}
