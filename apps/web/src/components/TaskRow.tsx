import { Box, ButtonBase, IconButton, Stack, Typography } from '@mui/material';
import {
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  CircleIcon,
  FlagIcon,
  ListChecksIcon,
  PauseIcon,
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
import { dueLabel, holdLabel, timeLabel } from '../lib/dueLabel';
import { sage } from '../theme/tokens';
import { CategoryIcon } from './CategoryIcon';

export interface TaskRowProps {
  task: Task;
  category: CategoryRow | undefined;
  today: string;
  steps?: { done: number; total: number };
  /** Show the due date, for lists beyond today. */
  showDate?: boolean;
  /** Show the category, off on a category's own page. */
  showCategory?: boolean;
  done?: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** Quick actions under the row, such as Still waiting's. */
  actions?: ReactNode;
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

/** One task in a list: a round check, the title and a quiet line of details. */
export function TaskRow({
  task,
  category,
  today,
  steps,
  showDate,
  showCategory = true,
  done,
  onToggle,
  onOpen,
  actions,
}: TaskRowProps) {
  const { user } = useDevice();
  const look = categoryLook(category?.color);
  const held = task.status === TaskStatus.OnHold && !isBackFromHold(task);
  const meta: ReactNode[] = [];
  if (showCategory && category)
    meta.push(
      <Meta key="c">
        <CategoryIcon name={category.icon} size={14} color={look.text} />
        <Typography variant="caption">{category.name}</Typography>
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
  else if (showDate && task.dueDate && task.dueDate !== today)
    meta.push(
      <Typography key="d" variant="caption" color="text.secondary">
        {dueLabel(task.dueDate, today)}
      </Typography>,
    );
  if (task.dueTime)
    meta.push(
      <Typography key="t" variant="caption" color="text.secondary">
        {timeLabel(task.dueTime)}
      </Typography>,
    );
  if (isRepeating(task))
    meta.push(
      <Meta key="r">
        <ArrowsClockwiseIcon size={14} aria-label="Repeats" />
      </Meta>,
    );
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
        display: 'flex',
        alignItems: 'flex-start',
        gap: 0.5,
        px: 1,
        py: 0.5,
      }}
    >
      <IconButton
        onClick={onToggle}
        aria-label={
          done ? `Mark ${task.title} not done` : `Mark ${task.title} done`
        }
        sx={{ color: done ? 'primary.main' : 'text.secondary', mt: 0.25 }}
      >
        {done ? (
          <CheckCircleIcon size={24} weight="fill" />
        ) : (
          <CircleIcon size={24} weight="light" />
        )}
      </IconButton>
      <Box sx={{ flex: 1, minWidth: 0, py: 1 }}>
        <ButtonBase
          onClick={onOpen}
          sx={{
            display: 'block',
            width: '100%',
            textAlign: 'left',
            borderRadius: 1,
          }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography
              sx={{
                flex: 1,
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
            {task.priority === 'high' && !done && (
              <FlagIcon
                size={16}
                weight="fill"
                color={sage.rose}
                aria-label="High priority"
              />
            )}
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
        {actions && (
          <Stack
            direction="row"
            sx={{ gap: 0.5, mt: 0.5, ml: -1, flexWrap: 'wrap' }}
          >
            {actions}
          </Stack>
        )}
      </Box>
    </Box>
  );
}
