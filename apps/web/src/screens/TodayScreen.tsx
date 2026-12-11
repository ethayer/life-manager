import { Box, Fade, Stack, Typography } from '@mui/material';
import { LeafIcon, SparkleIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { PasskeyNudge } from '../components/PasskeyNudge';
import { TodayLists } from '../components/TodayLists';
import {
  plainGreeting,
  useKindWords,
  useMoment,
  useWelcomeBack,
} from '../lib/kindWords';
import { dateInZone } from '@sage/shared';
import { useUser } from '../lib/session';
import { useDevice } from '../lib/device';
import { affirmationShadow, sage } from '../theme/tokens';
import { PageTitle } from '../components/PageTitle';

/** When none of your phrases fit right now. */
const FALLBACK = 'You don’t have to do everything today.';
/** Takes the affirmation's place once today's list is empty and done. */
const ALL_DONE = 'That’s everything for today. Well done.';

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
  const [allDone, setAllDone] = useState(false);
  const level = user.affirmationLevel ?? 'few';
  const moment = useMoment();
  const greeting = useKindWords('todayGreeting');
  const card = useKindWords('todayCard');
  const finish = useKindWords('allDone');
  // Back after a few days away: a welcome takes the card's place today.
  const back = useWelcomeBack(dateInZone(user.timezone));
  const welcome = useKindWords('welcomeBack');

  const firstName = user.displayName.split(/\s+/)[0];
  // A greeting can name you itself ({name}); otherwise the name follows.
  const named = !!greeting && !!firstName && greeting.includes(firstName);
  const title = named
    ? greeting
    : `${greeting ?? plainGreeting(moment)}, ${firstName}`;
  const line = allDone
    ? (finish ?? ALL_DONE)
    : ((back ? welcome : null) ?? card ?? FALLBACK);

  return (
    <Stack spacing={3}>
      <Box>
        <PageTitle>{moment ? title : ' '}</PageTitle>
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

      {level !== 'off' && (
        /* On phones a full-bleed banner: the background reaches the screen's
          edges (the shell sets the container) while its content keeps the
          page column. From tablet width up it is a regular rounded card. */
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
          {/* A quiet finish: the line softly changes, no fanfare. */}
          <Fade in key={line} timeout={600}>
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: 'center' }}
              role={allDone ? 'status' : undefined}
            >
              {allDone ? (
                <SparkleIcon
                  size={24}
                  weight="duotone"
                  color={sage.creamText}
                />
              ) : (
                <LeafIcon size={24} weight="duotone" color={sage.creamText} />
              )}
              <Typography
                sx={{
                  fontFamily: (t) => t.typography.h1.fontFamily,
                  fontSize: '1.125rem',
                }}
              >
                {moment ? line : ' '}
              </Typography>
            </Stack>
          </Fade>
        </Box>
      )}

      <TodayLists onAllDone={setAllDone} />
    </Stack>
  );
}
