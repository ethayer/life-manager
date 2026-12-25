import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import {
  ArrowsClockwiseIcon,
  ListChecksIcon,
  PauseIcon,
  PlantIcon,
} from '@phosphor-icons/react';
import {
  isBackFromHold,
  isRepeating,
  type CategoryRow,
  type TaskRow as Task,
  TaskStatus,
} from '@sage/shared';
import type { ReactNode } from 'react';
import { categoryLook } from '../lib/categoryLook';
import { useDevice } from '../lib/device';
import { useGoalOf } from '../lib/goals';
import { dueLabel, holdLabel, timeLabel } from '../lib/dueLabel';
import { sage } from '../theme/tokens';
import { CategoryIcon } from './CategoryIcon';
import { RoundCheck } from './RoundCheck';

export interface TaskRowProps {
  task: Task;
  category: CategoryRow | undefined;
  today: string;
  steps?: { done: number; total: number };
  /** Show the due date at the end of the row; on unless turned off. */
  showDate?: boolean;
  /** Show the category, off on a category's own page. */
  showCategory?: boolean;
  /** Name the goal it moves forward; off on the goal's own page. */
  showGoal?: boolean;
  done?: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** A control at the row's end, such as Still waiting's ⋯ menu. */
  trailing?: ReactNode;
  /** Shown under the title, such as the task's steps on Today. */
  below?: ReactNode;
}

function Meta({ children }: { children: ReactNode }) {
  return (
    <Stack
      direction="row"
      spacing={0.5}
      sx={{ alignItems: 'center', color: 'text.secondary' }}
    >
      {children}
    </Stack>
  );
}

/** Read out, not shown. */
const visuallyHidden = {
  position: 'absolute',
  // Strings, since a bare 1 in sx means 100%.
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
} as const;

/**
 * Which category a task is in, beside its title where tasks from many
 * categories mix (Today). Categories have no colours: one quiet tint.
 */
function CategoryChip({
  category,
  muted,
}: {
  category: CategoryRow;
  muted?: boolean;
}) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        maxWidth: '100%',
        px: 1,
        py: 0.25,
        borderRadius: 999,
        bgcolor: 'background.default',
        color: categoryLook.text,
        opacity: muted ? 0.6 : 1,
        flexShrink: 0,
      }}
    >
      <CategoryIcon name={category.icon} size={14} color={categoryLook.text} />
      <Typography
        variant="caption"
        sx={{
          color: 'inherit',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {category.name}
      </Typography>
    </Box>
  );
}

/** One task in a list: a round check, the title and a quiet line of details. */
export function TaskRow({
  task,
  category,
  today,
  steps,
  // On by default, so every list shows its date the same way.
  showDate = true,
  showCategory = true,
  showGoal = true,
  done,
  onToggle,
  onOpen,
  trailing,
  below,
}: TaskRowProps) {
  const { user } = useDevice();
  const held = task.status === TaskStatus.OnHold && !isBackFromHold(task);
  const goal = useGoalOf(task);
  const meta: ReactNode[] = [];
  if (showGoal && goal)
    meta.push(
      <Meta key="g">
        <PlantIcon size={14} />
        <Typography
          variant="caption"
          sx={{
            maxWidth: '16em',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          <Box component="span" sx={visuallyHidden}>
            Goal:{' '}
          </Box>
          {goal.title}
        </Typography>
      </Meta>,
    );
  // Medium is the usual, so only High and Low say so: a dot and a word.
  if (task.priority !== 'medium')
    meta.push(
      <Meta key="p">
        <Box
          aria-hidden
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            flexShrink: 0,
            bgcolor: task.priority === 'high' ? sage.rose : sage.primaryTint,
          }}
        />
        <Typography variant="caption">
          {task.priority === 'high' ? 'High' : 'Low'}
          <Box component="span" sx={visuallyHidden}>
            {' '}
            priority
          </Box>
        </Typography>
      </Meta>,
    );
  if (held)
    meta.push(
      <Meta key="h">
        <PauseIcon size={14} />
        <Typography variant="caption">
          {task.holdUntil
            ? `Back ${holdLabel(task.holdUntil, user.timezone, today)}`
            : 'No end date'}
        </Typography>
      </Meta>,
    );
  // The due date sits at the row's end, as in the design, with its time.
  const dueAt = !held && !done && showDate ? task.dueDate : null;
  if (task.dueTime && !dueAt)
    meta.push(
      <Typography key="t" variant="caption" color="text.secondary">
        {timeLabel(task.dueTime)}
      </Typography>,
    );
  // The repeat mark always sits at the row's end, beside the date when
  // there is one, and on its own for a someday task that repeats.
  const repeats = isRepeating(task) && !done;
  if (steps?.total)
    meta.push(
      <Meta key="s">
        <ListChecksIcon size={14} />
        <Typography variant="caption">
          {steps.done}/{steps.total}
        </Typography>
      </Meta>,
    );

  return (
    <Box
      sx={{
        // The open button stretches over the whole row (see below), so the
        // row is the positioning box for its ripple and its hit area.
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 0.5,
        px: 1,
        py: 0.5,
        transition: 'background-color 200ms',
        '@media (hover: hover)': {
          '&:hover': { bgcolor: 'action.hover' },
        },
        '&:has(.task-open.Mui-focusVisible)': { bgcolor: 'action.hover' },
      }}
    >
      {/* Controls sit above the stretched button so they act on their own. */}
      <Box sx={{ mt: 0.25, position: 'relative', zIndex: 1 }}>
        <RoundCheck
          checked={!!done}
          onChange={onToggle}
          label={
            done ? `Mark ${task.title} not done` : `Mark ${task.title} done`
          }
        />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, py: 1 }}>
        <ButtonBase
          className="task-open"
          onClick={onOpen}
          sx={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            // Static, so the ripple and the ::before hit area below position
            // against the row and fill the whole card row, not just the text.
            position: 'static',
            '&::before': { content: '""', position: 'absolute', inset: 0 },
            // A soft sage wash instead of the default grey splash.
            '& .MuiTouchRipple-root': { color: 'primary.main' },
            '& .MuiTouchRipple-rippleVisible': { opacity: 0.12 },
            '& .MuiTouchRipple-ripplePulsate': { opacity: 0.08 },
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
            <Box
              sx={{
                flex: 1,
                minWidth: 0,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                columnGap: 1,
                rowGap: 0.5,
              }}
            >
              <Typography
                sx={{
                  minWidth: 0,
                  overflowWrap: 'anywhere',
                  ...(done && {
                    color: 'text.secondary',
                    textDecoration: 'line-through',
                  }),
                }}
              >
                {task.title}
              </Typography>
              {showCategory && category && (
                <CategoryChip category={category} muted={done} />
              )}
            </Box>
          </Stack>
          {meta.length > 0 && !done && (
            <Stack
              direction="row"
              sx={{
                mt: 0.25,
                columnGap: 1.5,
                rowGap: 0.25,
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              {meta}
            </Stack>
          )}
        </ButtonBase>
        {below}
      </Box>
      {(dueAt || repeats) && (
        <Stack
          sx={{
            flexShrink: 0,
            alignItems: 'flex-end',
            pt: 1.25,
            pr: 1,
            // Words only: a tap here still opens the task.
            pointerEvents: 'none',
          }}
        >
          <Stack
            direction="row"
            spacing={0.5}
            sx={{
              alignItems: 'center',
              // A date's line height, so a lone repeat mark sits level too.
              minHeight: '20px',
              color: dueAt === today ? sage.primaryText : 'text.secondary',
            }}
          >
            {repeats && <ArrowsClockwiseIcon size={14} aria-label="Repeats" />}
            {dueAt && (
              <Typography
                variant="body2"
                sx={{ color: 'inherit', whiteSpace: 'nowrap' }}
              >
                {dueLabel(dueAt, today)}
              </Typography>
            )}
          </Stack>
          {dueAt && task.dueTime && (
            <Typography variant="caption" color="text.secondary">
              {timeLabel(task.dueTime)}
            </Typography>
          )}
        </Stack>
      )}
      {trailing && (
        <Box sx={{ mt: 0.5, position: 'relative', zIndex: 1, flexShrink: 0 }}>
          {trailing}
        </Box>
      )}
    </Box>
  );
}
