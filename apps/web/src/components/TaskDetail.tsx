import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  Drawer,
  IconButton,
  InputBase,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  ArchiveIcon,
  ArrowsClockwiseIcon,
  CheckCircleIcon,
  CircleIcon,
  PauseIcon,
  PlusIcon,
  SunHorizonIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  describeRepeat,
  HoldChoice,
  isBackFromHold,
  Priority,
  type SubTaskRow,
  type TaskPatch,
  type TaskRow,
  TaskStatus,
} from '@sage/shared';
import { type ReactNode, useState } from 'react';
import { useDevice } from '../lib/device';
import { holdLabel } from '../lib/dueLabel';
import {
  useCategories,
  useOpenTask,
  useSubTasks,
  useTask,
  useTaskActions,
} from '../lib/useTaskData';
import { CategoryIcon } from './CategoryIcon';
import { HoldMenu } from './HoldMenu';
import { RepeatDialog } from './RepeatDialog';

const PANEL_WIDTH = 440;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack spacing={0.75}>
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ lineHeight: 1.5 }}
      >
        {label}
      </Typography>
      {children}
    </Stack>
  );
}

/** A text field that saves when you leave it. */
function SavedText({
  value,
  onSave,
  ...props
}: {
  value: string;
  onSave: (v: string) => void;
} & Omit<
  React.ComponentProps<typeof TextField>,
  'value' | 'onChange' | 'onBlur'
>) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  // Another device changed it: show theirs.
  if (value !== seen) {
    setSeen(value);
    setDraft(value);
  }
  return (
    <TextField
      {...props}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft !== value && onSave(draft)}
    />
  );
}

function Steps({ task, steps }: { task: TaskRow; steps: SubTaskRow[] }) {
  const actions = useTaskActions();
  const [title, setTitle] = useState('');
  const add = () => {
    if (!title.trim()) return;
    void actions.addStep(task.id, title, (steps.at(-1)?.sortOrder ?? 0) + 1);
    setTitle('');
  };
  return (
    <Stack spacing={0.25}>
      {steps.map((s) => (
        <Stack key={s.id} direction="row" sx={{ alignItems: 'center' }}>
          <Checkbox
            checked={s.done}
            onChange={(e) =>
              void actions.updateStep(s.id, { done: e.target.checked })
            }
            slotProps={{ input: { 'aria-label': s.title } }}
            icon={<CircleIcon size={20} weight="light" />}
            checkedIcon={<CheckCircleIcon size={20} weight="fill" />}
            sx={{ ml: -1 }}
          />
          <InputBase
            key={`${s.id}-${s.version}`}
            defaultValue={s.title}
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (!v) void actions.removeStep(s.id);
              else if (v !== s.title)
                void actions.updateStep(s.id, { title: v });
            }}
            inputProps={{ 'aria-label': 'Step' }}
            sx={{
              flex: 1,
              ...(s.done && {
                color: 'text.secondary',
                textDecoration: 'line-through',
              }),
            }}
          />
          <IconButton
            size="small"
            aria-label={`Remove ${s.title}`}
            onClick={() => void actions.removeStep(s.id)}
          >
            <XIcon size={16} />
          </IconButton>
        </Stack>
      ))}
      <Stack direction="row" sx={{ alignItems: 'center' }}>
        <IconButton
          size="small"
          aria-label="Add step"
          onClick={add}
          sx={{ ml: -0.5, mr: 0.5 }}
        >
          <PlusIcon size={18} />
        </IconButton>
        <InputBase
          placeholder="Add a step"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          onBlur={add}
          inputProps={{ 'aria-label': 'New step' }}
          sx={{ flex: 1 }}
        />
      </Stack>
    </Stack>
  );
}

function Detail({ task, onClose }: { task: TaskRow; onClose: () => void }) {
  const { user } = useDevice();
  const actions = useTaskActions();
  const categories = useCategories() ?? [];
  const steps = useSubTasks(task.id) ?? [];
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [holdAnchor, setHoldAnchor] = useState<HTMLElement | null>(null);
  const today = actions.today();
  const update = (data: TaskPatch) => void actions.update(task.id, data);
  const done = task.status === TaskStatus.Done;
  const held = task.status === TaskStatus.OnHold && !isBackFromHold(task);
  const repeat = describeRepeat(task);

  return (
    <Stack sx={{ height: '100%' }}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 1,
          py: 1,
        }}
      >
        <IconButton aria-label="Close" onClick={onClose}>
          <XIcon size={22} />
        </IconButton>
        <Tooltip title="Move to the Archive">
          <IconButton
            aria-label="Move to the Archive"
            onClick={() => {
              void actions.remove(task);
              onClose();
            }}
          >
            <ArchiveIcon size={22} weight="light" />
          </IconButton>
        </Tooltip>
      </Stack>

      <Stack spacing={3} sx={{ flex: 1, overflowY: 'auto', px: 3, pb: 3 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
          <IconButton
            aria-label={done ? 'Mark not done' : 'Mark done'}
            onClick={() =>
              done
                ? update({ status: TaskStatus.Open, completedAt: null })
                : void actions.complete(task)
            }
            sx={{ color: done ? 'primary.main' : 'text.secondary', ml: -1 }}
          >
            {done ? (
              <CheckCircleIcon size={28} weight="fill" />
            ) : (
              <CircleIcon size={28} weight="light" />
            )}
          </IconButton>
          <SavedText
            value={task.title}
            onSave={(v) => v.trim() && update({ title: v.trim() })}
            variant="standard"
            multiline
            fullWidth
            slotProps={{
              input: {
                disableUnderline: true,
                sx: { fontSize: '1.375rem', fontWeight: 500 },
              },
              htmlInput: { 'aria-label': 'Title' },
            }}
            sx={{ pt: 0.5 }}
          />
        </Stack>

        {held && (
          <Alert
            severity="info"
            icon={<PauseIcon size={20} />}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => void actions.bringBack(task)}
              >
                Bring back
              </Button>
            }
          >
            {task.holdUntil
              ? `On hold until ${holdLabel(task.holdUntil, user.timezone, today)}`
              : 'On hold, with no end date'}
          </Alert>
        )}

        <Field label="Category">
          <TextField
            select
            size="small"
            value={
              categories.some((c) => c.id === task.categoryId)
                ? task.categoryId
                : ''
            }
            onChange={(e) => update({ categoryId: e.target.value })}
            slotProps={{ htmlInput: { 'aria-label': 'Category' } }}
          >
            {categories.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: 'center' }}
                >
                  <CategoryIcon name={c.icon} size={18} />
                  <span>{c.name}</span>
                </Stack>
              </MenuItem>
            ))}
          </TextField>
        </Field>

        <Field label="Priority">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={task.priority}
            onChange={(_, v: Priority | null) => v && update({ priority: v })}
            aria-label="Priority"
          >
            <ToggleButton value={Priority.Low}>Low</ToggleButton>
            <ToggleButton value={Priority.Medium}>Medium</ToggleButton>
            <ToggleButton value={Priority.High}>High</ToggleButton>
          </ToggleButtonGroup>
        </Field>

        <Field label="Due">
          <Stack direction="row" spacing={1}>
            <TextField
              type="date"
              size="small"
              value={task.dueDate ?? ''}
              onChange={(e) => update({ dueDate: e.target.value || null })}
              slotProps={{ htmlInput: { 'aria-label': 'Due date' } }}
              sx={{ flex: 1 }}
            />
            <TextField
              type="time"
              size="small"
              value={task.dueTime ?? ''}
              onChange={(e) => update({ dueTime: e.target.value || null })}
              disabled={!task.dueDate}
              slotProps={{ htmlInput: { 'aria-label': 'Due time' } }}
              sx={{ width: 140 }}
            />
          </Stack>
          {!task.dueDate && (
            <Typography variant="body2" color="text.secondary">
              No date: it waits in Someday.
            </Typography>
          )}
        </Field>

        <Field label="Repeat">
          <Button
            variant="outlined"
            startIcon={<ArrowsClockwiseIcon size={18} />}
            onClick={() => setRepeatOpen(true)}
            sx={{ alignSelf: 'flex-start' }}
          >
            {repeat ?? 'Doesn’t repeat'}
          </Button>
        </Field>

        <Field label="Steps">
          <Steps task={task} steps={steps} />
        </Field>

        <Field label="Notes">
          <SavedText
            value={task.notes ?? ''}
            onSave={(v) => update({ notes: v.trim() ? v : null })}
            multiline
            minRows={3}
            placeholder="Anything worth remembering"
            slotProps={{ htmlInput: { 'aria-label': 'Notes' } }}
          />
        </Field>
      </Stack>

      {!done && (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            p: 2,
            borderTop: 1,
            borderColor: 'divider',
            pb: 'calc(16px + env(safe-area-inset-bottom))',
          }}
        >
          <Button
            fullWidth
            variant="outlined"
            startIcon={<SunHorizonIcon size={18} />}
            onClick={() => {
              void actions.hold(task, HoldChoice.Tomorrow);
              onClose();
            }}
          >
            Tomorrow
          </Button>
          <Button
            fullWidth
            variant="outlined"
            startIcon={<PauseIcon size={18} />}
            onClick={(e) => setHoldAnchor(e.currentTarget)}
          >
            On Hold
          </Button>
        </Stack>
      )}
      <HoldMenu
        task={task}
        anchor={holdAnchor}
        onClose={() => setHoldAnchor(null)}
      />
      {repeatOpen && (
        <RepeatDialog
          task={task}
          today={today}
          open
          onClose={() => setRepeatOpen(false)}
          onSave={update}
        />
      )}
    </Stack>
  );
}

/**
 * The task in ?task=id: a panel on the right on wide screens, the whole
 * screen on a phone.
 */
export function TaskDetailHost() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const { openId, open } = useOpenTask();
  const task = useTask(openId);
  const close = () => open(null);
  const isOpen = !!openId && task !== null;
  const body = task ? (
    <Detail key={task.id} task={task} onClose={close} />
  ) : (
    <Box />
  );

  return wide ? (
    <Drawer
      anchor="right"
      open={isOpen}
      onClose={close}
      slotProps={{ paper: { sx: { width: PANEL_WIDTH } } }}
    >
      {body}
    </Drawer>
  ) : (
    <Dialog fullScreen open={isOpen} onClose={close}>
      {body}
    </Dialog>
  );
}
