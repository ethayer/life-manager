import {
  Box,
  Card,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import {
  CheckIcon,
  DotsThreeIcon,
  PauseIcon,
  SunHorizonIcon,
} from '@phosphor-icons/react';
import {
  HoldChoice,
  type CategoryRow,
  type TaskRow as Task,
} from '@sage/shared';
import { Fragment, type ReactNode, useState } from 'react';
import { useOpenTask, useStepCounts, useTaskActions } from '../lib/useTaskData';
import { HoldMenu } from './HoldMenu';
import { TaskRow } from './TaskRow';
import { TaskSteps } from './TaskSteps';

export function GroupHeading({
  title,
  count,
  hint,
  icon,
}: {
  title: string;
  count?: number;
  hint?: ReactNode;
  /** Drawn before the title, such as a category's icon. */
  icon?: ReactNode;
}) {
  return (
    <Stack spacing={0.25}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline' }}>
        {icon && (
          <Box
            sx={{
              alignSelf: 'center',
              display: 'flex',
              color: 'text.secondary',
            }}
          >
            {icon}
          </Box>
        )}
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
 * A card of task rows. With `quickActions`, each row has a ⋯ menu with
 * Done, Tomorrow and On Hold, as Still waiting does.
 */
export function TaskGroup({
  tasks,
  categories,
  today,
  showDate,
  showCategory,
  quickActions,
  flat,
  withSteps,
}: {
  tasks: Task[];
  categories: Map<string, CategoryRow>;
  today: string;
  showDate?: boolean;
  showCategory?: boolean;
  quickActions?: boolean;
  /** Inside a white panel: a quiet outline instead of a raised card. */
  flat?: boolean;
  /** Today: each task's steps under it, ticked in place. */
  withSteps?: boolean;
}) {
  const actions = useTaskActions();
  const steps = useStepCounts();
  const { open } = useOpenTask();
  const [hold, setHold] = useState<{ task: Task; anchor: HTMLElement } | null>(
    null,
  );
  const [menu, setMenu] = useState<{ task: Task; anchor: HTMLElement } | null>(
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
            steps={withSteps ? undefined : steps.get(t.id)}
            below={withSteps ? <TaskSteps task={t} /> : undefined}
            showDate={showDate}
            showCategory={showCategory}
            onToggle={() => void actions.complete(t)}
            onOpen={() => open(t.id)}
            trailing={
              quickActions && (
                <IconButton
                  aria-label={`More for ${t.title}`}
                  aria-haspopup="menu"
                  onClick={(e) => setMenu({ task: t, anchor: e.currentTarget })}
                  sx={{ width: 36, height: 36, color: 'text.secondary' }}
                >
                  <DotsThreeIcon size={20} weight="bold" />
                </IconButton>
              )
            }
          />
        </Fragment>
      ))}
      <Menu
        anchorEl={menu?.anchor}
        open={!!menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { 'aria-label': 'Task actions' } }}
      >
        <MenuItem
          onClick={() => {
            void actions.complete(menu!.task);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <CheckIcon size={18} weight="light" />
          </ListItemIcon>
          Done
        </MenuItem>
        <MenuItem
          onClick={() => {
            void actions.hold(menu!.task, HoldChoice.Tomorrow);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <SunHorizonIcon size={18} weight="light" />
          </ListItemIcon>
          Tomorrow
        </MenuItem>
        <MenuItem
          onClick={() => {
            // The hold choices open from the same ⋯, in its place.
            setHold(menu);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <PauseIcon size={18} weight="light" />
          </ListItemIcon>
          On Hold…
        </MenuItem>
      </Menu>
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
