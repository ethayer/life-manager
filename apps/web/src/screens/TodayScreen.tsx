import { Box, Stack, Typography } from '@mui/material';
import { LeafIcon, SparkleIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { PasskeyNudge } from '../components/PasskeyNudge';
import { TodayLists } from '../components/TodayLists';
import {
  plainGreeting,
  useKindPick,
  useKindWords,
  useMoment,
  useWelcomeBack,
} from '../lib/kindWords';
import { dateInZone } from '@sage/shared';
import { useUser } from '../lib/session';
import { useDevice } from '../lib/device';
import { sage } from '../theme/tokens';
import { AffirmationCard } from '../components/AffirmationCard';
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
  const card = useKindPick('todayCard');
  const finish = useKindPick('allDone');
  // Back after a few days away: a welcome takes the card's place today.
  const back = useWelcomeBack(dateInZone(user.timezone));
  const welcome = useKindPick('welcomeBack');

  const firstName = user.displayName.split(/\s+/)[0];
  // A greeting can name you itself ({name}); otherwise the name follows.
  const named = !!greeting && !!firstName && greeting.includes(firstName);
  const title = named
    ? greeting
    : `${greeting ?? plainGreeting(moment)}, ${firstName}`;
  const shown = allDone ? finish : ((back ? welcome : null) ?? card);
  const line = shown?.text ?? (allDone ? ALL_DONE : FALLBACK);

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
        // A quiet finish: the line softly changes, no fanfare.
        <AffirmationCard
          n={0}
          icon={allDone ? SparkleIcon : LeafIcon}
          iconName={shown?.icon}
          role={allDone ? 'status' : undefined}
        >
          {moment ? line : ' '}
        </AffirmationCard>
      )}

      <TodayLists onAllDone={setAllDone} />
    </Stack>
  );
}
