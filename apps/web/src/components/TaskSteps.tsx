import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import type { TaskRow as Task } from '@sage/shared';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSubTasks, useTaskActions } from '../lib/useTaskData';
import { CheckMark } from './CheckMark';

/** Shown before the rest wait behind "N more". */
const FIRST = 5;
/** Long enough to see the last check land before the task finishes. */
const FINISH_DELAY_MS = 450;
/** `color` at `amount` over `base`, as one solid color. Hex or rgb(). */
function mix(color: string, base: string, amount: number) {
  const rgb = (c: string) => {
    if (c.startsWith('#')) {
      const h =
        c.length === 4
          ? [...c.slice(1)].map((x) => x + x).join('')
          : c.slice(1);
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    }
    return (c.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map(Number);
  };
  const a = rgb(color);
  const b = rgb(base);
  const out = a.map((v, i) => Math.round(b[i] + (v - b[i]) * amount));
  return `rgb(${out.join(', ')})`;
}

/** From the top of a step to the middle of its check. */
const STEP_MID = 14;
/** Breathing room where a line meets a check. */
const GAP = 3;

/**
 * Where the tree's stem starts: under the task's own check, measured,
 * since the title above the steps can wrap to any height.
 */
function useStem(
  list: React.RefObject<HTMLUListElement | null>,
  shown: boolean,
) {
  const [stem, setStem] = useState<{ x: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const ul = list.current;
    const row = ul?.offsetParent as HTMLElement | null;
    const mark = row?.querySelector('.sage-check-mark');
    if (!ul || !row || !mark) return;
    const measure = () => {
      const m = mark.getBoundingClientRect();
      const u = ul.getBoundingClientRect();
      const next = {
        x: Math.round(m.left + m.width / 2 - u.left),
        top: Math.round(m.bottom + GAP - u.top),
      };
      setStem((prev) =>
        prev && prev.x === next.x && prev.top === next.top ? prev : next,
      );
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(row);
    return () => watch.disconnect();
  }, [list, shown]);
  return stem;
}

/**
 * A task's steps under its title on Today, each one ticked right there.
 * Ticking the last open step finishes the task.
 */
export function TaskSteps({ task }: { task: Task }) {
  const steps = useSubTasks(task.id);
  const actions = useTaskActions();
  const [expanded, setExpanded] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const stem = useStem(list, !!steps?.length);
  const finishing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(finishing.current), []);

  if (!steps?.length) return null;
  const shown = expanded ? steps : steps.slice(0, FIRST);
  const hidden = steps.length - shown.length;

  const toggle = (id: string, done: boolean) => {
    const saved = actions.updateStep(id, { done });
    clearTimeout(finishing.current);
    const allDone = steps.every((s) => (s.id === id ? done : s.done));
    if (done && allDone) {
      // Finish only once the last tick is saved, so the check-off sees it
      // and unticks it with the rest for the next time round.
      finishing.current = setTimeout(
        () => void saved.then(() => actions.complete(task)),
        FINISH_DELAY_MS,
      );
    }
  };

  return (
    // Above the row's stretched open button, so a tap here ticks a step.
    <Stack
      ref={list}
      component="ul"
      aria-label={`Steps for ${task.title}`}
      style={
        stem
          ? ({
              '--stem-x': `${stem.x}px`,
              '--stem-top': `${stem.top}px`,
            } as React.CSSProperties)
          : undefined
      }
      sx={(theme) => ({
        // A quiet tree: a stem from the task's check, a soft elbow into
        // each step, like the branches of a sprig.
        // Solid, already blended with the card: overlapping pieces of a
        // see-through line would show darker where they meet.
        '--tree': mix(
          theme.palette.primary.main,
          theme.palette.background.paper,
          0.35,
        ),
        '& > li': { position: 'relative' },
        '& > li::before, & > li:not(:last-of-type)::after': stem
          ? {
              content: '""',
              position: 'absolute',
              left: 'var(--stem-x)',
              pointerEvents: 'none',
            }
          : {},
        '& > li::before': stem
          ? {
              top: 0,
              height: `${STEP_MID}px`,
              width: `calc(6px - ${GAP}px - var(--stem-x))`,
              borderLeft: '1.5px solid var(--tree)',
              borderBottom: '1.5px solid var(--tree)',
              borderBottomLeftRadius: '8px',
            }
          : {},
        '& > li:first-of-type::before': stem
          ? {
              top: 'var(--stem-top)',
              height: `calc(${STEP_MID}px - var(--stem-top))`,
            }
          : {},
        '& > li:not(:last-of-type)::after': stem
          ? { top: 0, bottom: 0, borderLeft: '1.5px solid var(--tree)' }
          : {},
        position: 'relative',
        zIndex: 1,
        listStyle: 'none',
        m: 0,
        mt: 0.75,
        // The step boxes line up with the task's title.
        ml: '-6px',
        p: 0,
      })}
    >
      {shown.map((s) => (
        <Box component="li" key={s.id}>
          <ButtonBase
            role="checkbox"
            aria-checked={s.done}
            onClick={() => toggle(s.id, !s.done)}
            sx={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'flex-start',
              gap: 1,
              width: '100%',
              textAlign: 'left',
              py: 0.5,
              px: '6px',
              borderRadius: '8px',
              '@media (hover: hover)': {
                '&:hover': { bgcolor: 'background.default' },
              },
            }}
          >
            <Box sx={{ mt: '1px', display: 'flex' }}>
              <CheckMark state={s.done ? 'on' : 'off'} size={18} />
            </Box>
            <Typography
              variant="body2"
              sx={{
                minWidth: 0,
                overflowWrap: 'anywhere',
                color: s.done ? 'text.secondary' : 'text.primary',
                opacity: s.done ? 0.8 : 1,
                transition: 'color 300ms, opacity 300ms',
              }}
            >
              {s.title}
            </Typography>
          </ButtonBase>
        </Box>
      ))}
      {hidden > 0 && (
        <Box component="li">
          <ButtonBase
            onClick={() => setExpanded(true)}
            sx={{
              py: 0.5,
              px: '6px',
              borderRadius: '8px',
              color: 'text.secondary',
              '@media (hover: hover)': {
                '&:hover': { color: 'text.primary' },
              },
            }}
          >
            <Typography variant="body2" sx={{ color: 'inherit' }}>
              {hidden} more
            </Typography>
          </ButtonBase>
        </Box>
      )}
    </Stack>
  );
}
