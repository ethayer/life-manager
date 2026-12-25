import { Box } from '@mui/material';
import { CategoryIcon } from './CategoryIcon';
import { claimedPhrases } from '../lib/pageClaims';
import { CheckCircleIcon, LeafIcon } from '@phosphor-icons/react';
import {
  LET_GO_TOASTS_PER_DAY,
  pickAffirmation,
  placementShows,
} from '@sage/shared';
import { useEffect, useRef } from 'react';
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
 * A plain "Task completed" toast after each check-off, with Undo for a slip,
 * and small kind words after setting something aside (with kind words in
 * many places, once a day at most).
 */
export function KindToasts() {
  const toast = useToast();
  const level = useAffirmationLevel();
  const phrases = useAffirmations();
  const moment = useMoment();
  // The handler reads these when an event comes, not when it was set up.
  const latest = useRef({ level, phrases, moment });
  latest.current = { level, phrases, moment };

  useEffect(
    () =>
      onKind(({ type, task, undo }) => {
        if (type === 'checked') {
          toast({
            icon: <CheckCircleIcon size={20} weight="duotone" />,
            message: 'Task completed',
            action: undo && { label: 'Undo', onClick: () => void undo() },
          });
          return;
        }
        setTimeout(() => {
          const { level, phrases, moment } = latest.current;
          if (!phrases || !moment) return;
          const placement = 'letGoToast';
          if (!placementShows(placement, level)) return;
          const pick = pickAffirmation(
            phrases,
            { ...moment, movedOn: true },
            placement,
            { seed: task.id, recent: claimedPhrases() },
          );
          if (!pick) return;
          if (!takeToast(placement, moment.date, LET_GO_TOASTS_PER_DAY)) return;
          toast({
            icon: pick.icon ? (
              <CategoryIcon name={pick.icon} size={20} weight="duotone" />
            ) : (
              <LeafIcon size={20} weight="duotone" />
            ),
            message: (
              <>
                <Box component="span" sx={{ display: 'block', opacity: 0.8 }}>
                  {`“${task.title}” can wait`}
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
