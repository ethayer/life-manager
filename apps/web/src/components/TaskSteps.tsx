import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import type { TaskRow as Task } from '@sage/shared';
import { useEffect, useRef, useState } from 'react';
import { useSubTasks, useTaskActions } from '../lib/useTaskData';
import { CheckMark } from './CheckMark';

/** Shown before the rest wait behind "N more". */
const FIRST = 5;
/** Long enough to see the last check land before the task finishes. */
const FINISH_DELAY_MS = 450;

/**
 * A task's steps under its title on Today, each one ticked right there.
 * Ticking the last open step finishes the task.
 */
export function TaskSteps({ task }: { task: Task }) {
  const steps = useSubTasks(task.id);
  const actions = useTaskActions();
  const [expanded, setExpanded] = useState(false);
  const finishing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(finishing.current), []);

  if (!steps?.length) return null;
  const shown = expanded ? steps : steps.slice(0, FIRST);
  const hidden = steps.length - shown.length;

  const toggle = (id: string, done: boolean) => {
    void actions.updateStep(id, { done });
    clearTimeout(finishing.current);
    const allDone = steps.every((s) => (s.id === id ? done : s.done));
    if (done && allDone) {
      finishing.current = setTimeout(
        () => void actions.complete(task),
        FINISH_DELAY_MS,
      );
    }
  };

  return (
    // Above the row's stretched open button, so a tap here ticks a step.
    <Stack
      component="ul"
      aria-label={`Steps for ${task.title}`}
      sx={{
        position: 'relative',
        zIndex: 1,
        listStyle: 'none',
        m: 0,
        mt: 0.75,
        // The step boxes line up with the task's title.
        ml: '-6px',
        p: 0,
      }}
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
              ml: '26px',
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
