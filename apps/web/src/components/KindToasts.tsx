import { Box } from '@mui/material';
import { CategoryIcon } from './CategoryIcon';
import { claimedPhrases } from '../lib/pageClaims';
import { LeafIcon } from '@phosphor-icons/react';
import {
  CHECK_OFF_TOASTS_PER_DAY,
  LET_GO_TOASTS_PER_DAY,
  pickAffirmation,
  placementShows,
  Priority,
} from '@sage/shared';
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { onKind } from '../lib/kindEvents';
import {
  takeToast,
  useAffirmationLevel,
  useAffirmations,
  useMoment,
} from '../lib/kindWords';
import { useToast } from './toast';

/** Lets the day's numbers catch up with the change before picking. */
const SETTLE_MS = 400;

/**
 * Small kind words after a check-off or after setting something aside,
 * with kind words in many places. Check-offs speak up for the first of
 * the day, a High priority one, or the last one away from Today (which
 * says so itself), a few times a day at most; letting go, once a day.
 */
export function KindToasts() {
  const toast = useToast();
  const { pathname } = useLocation();
  const level = useAffirmationLevel();
  const phrases = useAffirmations();
  const moment = useMoment();
  // The handler reads these when an event comes, not when it was set up.
  const latest = useRef({ level, phrases, moment, pathname });
  latest.current = { level, phrases, moment, pathname };

  useEffect(
    () =>
      onKind(({ type, task }) => {
        setTimeout(() => {
          const { level, phrases, moment, pathname } = latest.current;
          if (!phrases || !moment) return;
          const placement = type === 'checked' ? 'checkOffToast' : 'letGoToast';
          if (!placementShows(placement, level)) return;
          if (type === 'checked') {
            const first = moment.done === 1;
            const high = task.priority === Priority.High;
            const last =
              moment.dayStates.includes('allDone') && pathname !== '/';
            if (!first && !high && !last) return;
            if (moment.dayStates.includes('allDone') && pathname === '/')
              return;
          }
          const pick = pickAffirmation(
            phrases,
            type === 'letGo' ? { ...moment, movedOn: true } : moment,
            placement,
            { seed: task.id, recent: claimedPhrases() },
          );
          if (!pick) return;
          const cap =
            type === 'checked'
              ? CHECK_OFF_TOASTS_PER_DAY
              : LET_GO_TOASTS_PER_DAY;
          if (!takeToast(placement, moment.date, cap)) return;
          toast({
            icon: pick.icon ? (
              <CategoryIcon name={pick.icon} size={20} weight="duotone" />
            ) : (
              <LeafIcon size={20} weight="duotone" />
            ),
            message: (
              <>
                <Box component="span" sx={{ display: 'block', opacity: 0.8 }}>
                  {type === 'checked'
                    ? `“${task.title}” done`
                    : `“${task.title}” can wait`}
                </Box>
                <Box component="span" sx={{ display: 'block' }}>
                  {pick.text}
                </Box>
              </>
            ),
          });
        }, SETTLE_MS);
      }),
    [toast],
  );

  return null;
}
