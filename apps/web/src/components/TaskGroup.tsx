import { Button, Card, Divider, Stack, Typography } from '@mui/material';
import {
  HoldChoice,
  type CategoryRow,
  type TaskRow as Task,
} from '@sage/shared';
import { Fragment, type ReactNode, useState } from 'react';
import { useOpenTask, useStepCounts, useTaskActions } from '../lib/useTaskData';
import { HoldMenu } from './HoldMenu';
import { TaskRow } from './TaskRow';

export function GroupHeading({
  title,
  count,
  hint,
}: {
  title: string;
  count?: number;
  hint?: ReactNode;
}) {
  return (
    <Stack spacing={0.25}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
        <Typography variant="h3" component="h2">
          {title}
        </Typography>
        {count !== undefined && (
          <Typography color="text.secondary">{count}</Typography>
        )}
      </Stack>
      {hint && (
        <Typography variant="body2" color="text.secondary">
          {hint}
        </Typography>
      )}
    </Stack>
  );
}

/**
 * A card of task rows. With `quickActions`, each row offers Done,
 * Tomorrow and On Hold, as Still waiting does.
 */
export function TaskGroup({
  tasks,
  categories,
  today,
  showDate,
  showCategory,
  quickActions,
  flat,
}: {
  tasks: Task[];
  categories: Map<string, CategoryRow>;
  today: string;
  showDate?: boolean;
  showCategory?: boolean;
  quickActions?: boolean;
  /** Inside a white panel: a quiet outline instead of a raised card. */
  flat?: boolean;
}) {
  const actions = useTaskActions();
  const steps = useStepCounts();
  const { open } = useOpenTask();
  const [hold, setHold] = useState<{ task: Task; anchor: HTMLElement } | null>(
    null,
  );

  return (
    <Card
      sx={
        flat
          ? { boxShadow: 'none', border: 1, borderColor: 'background.default' }
          : undefined
      }
    >
      {tasks.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && <Divider sx={{ ml: 7 }} />}
          <TaskRow
            task={t}
            category={categories.get(t.categoryId)}
            today={today}
            steps={steps.get(t.id)}
            showDate={showDate}
            showCategory={showCategory}
            onToggle={() => void actions.complete(t)}
            onOpen={() => open(t.id)}
            actions={
              quickActions && (
                <>
                  <Button size="small" onClick={() => void actions.complete(t)}>
                    Done
                  </Button>
                  <Button
                    size="small"
                    onClick={() => void actions.hold(t, HoldChoice.Tomorrow)}
                  >
                    Tomorrow
                  </Button>
                  <Button
                    size="small"
                    onClick={(e) =>
                      setHold({ task: t, anchor: e.currentTarget })
                    }
                  >
                    On Hold
                  </Button>
                </>
              )
            }
          />
        </Fragment>
      ))}
      {hold && (
        <HoldMenu
          task={hold.task}
          anchor={hold.anchor}
          onClose={() => setHold(null)}
        />
      )}
    </Card>
  );
}
