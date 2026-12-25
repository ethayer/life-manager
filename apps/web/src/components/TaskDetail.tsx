import {
  Box,
  Button,
  ButtonBase,
  Card,
  Dialog,
  IconButton,
  InputBase,
  ListItemIcon,
  Menu,
  MenuItem,
  Popover,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  type Modifier,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  ArchiveIcon,
  ArrowLeftIcon,
  DotsSixVerticalIcon,
  DotsThreeIcon,
  PauseIcon,
  PlusIcon,
  SparkleIcon,
  XIcon,
} from '@phosphor-icons/react';
import {
  ARCHIVE_DAYS,
  addDays,
  describeRepeat,
  HoldChoice,
  isBackFromHold,
  Priority,
  type SubTaskRow,
  type TaskPatch,
  type TaskRow,
  TaskStatus,
} from '@sage/shared';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from './ConfirmDialog';
import { LAST_CATEGORY, useCategoryGuesser } from '../lib/categoryGuess';
import { categoryLook } from '../lib/categoryLook';
import { blankTask } from '../lib/taskActions';
import { nativePickerNeedsLooseFocus } from '../lib/nativePicker';
import { useDevice } from '../lib/device';
import { dueLabel, holdLabel, timeLabel } from '../lib/dueLabel';
import {
  NEW_TASK,
  useCategories,
  useOpenTask,
  useSubTasks,
  useTask,
  useTaskActions,
} from '../lib/useTaskData';
import { sage } from '../theme/tokens';
import { CategoryIcon } from './CategoryIcon';
import { HoldMenu } from './HoldMenu';
import { RepeatDialog } from './RepeatDialog';
import { RoundCheck } from './RoundCheck';
import { TagChip } from './TagChip';
import { TagCloud } from './TagCloud';
import { tagIdsOf, useTags } from '../lib/tags';
import { useTaskMatchPicker } from './TaskMatches';
import { CountPerField, GoalField } from './TaskGoalFields';
import { useGoalOf } from '../lib/goals';
import { useToast } from './toast';
import { ResizablePane } from './ResizablePane';
import { RichTextField } from './richText/RichTextField';

/** Desktop: a white side panel. Phone: a page of white cards on sage. */
type Layout = 'panel' | 'page';

/** Small links inside field rows, in the deep sage text shade. */
const linkSx = {
  typography: 'body2',
  color: sage.primaryText,
  '&:hover': { color: 'text.primary' },
} as const;

/** A labelled field: the word on the left, its control on the right. */
function FieldRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        py: 1.25,
        minHeight: 52,
      }}
    >
      <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
        {label}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 2,
          minWidth: 0,
          textAlign: 'right',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

function CategoryField({
  task,
  update,
  suggested,
}: {
  task: TaskRow;
  update: (d: TaskPatch) => void;
  /** Guessed from the title, not chosen: shows a small sparkle. */
  suggested?: boolean;
}) {
  const categories = useCategories() ?? [];
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = categories.find((c) => c.id === task.categoryId);
  const look = categoryLook;
  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={`Category: ${current?.name ?? 'none'}${
          suggested ? ', suggested from the title' : ''
        }. Change`}
        title={
          suggested ? 'Suggested from your tasks. Tap to change.' : undefined
        }
        sx={{
          gap: 0.75,
          px: 1.5,
          py: 0.75,
          borderRadius: 1,
          bgcolor: 'background.default',
          color: look.text,
          typography: 'body2',
        }}
      >
        <CategoryIcon name={current?.icon} size={16} color={look.text} />
        {current?.name ?? 'Choose'}
        {suggested && (
          <SparkleIcon
            size={14}
            weight="fill"
            aria-hidden
            style={{ opacity: 0.8 }}
          />
        )}
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {categories.map((c) => (
          <MenuItem
            key={c.id}
            selected={c.id === task.categoryId}
            onClick={() => {
              update({ categoryId: c.id });
              setAnchor(null);
            }}
          >
            <ListItemIcon>
              <CategoryIcon name={c.icon} size={18} color={categoryLook.text} />
            </ListItemIcon>
            {c.name}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

const PRIORITIES: Array<{ value: Priority; label: string }> = [
  { value: Priority.High, label: 'High' },
  { value: Priority.Medium, label: 'Medium' },
  { value: Priority.Low, label: 'Low' },
];

/** A soft segmented control: the chosen one sits raised on white. */
function PriorityField({
  task,
  update,
}: {
  task: TaskRow;
  update: (d: TaskPatch) => void;
}) {
  return (
    <Box
      role="group"
      aria-label="Priority"
      sx={{
        display: 'inline-flex',
        gap: 0.5,
        p: 0.5,
        borderRadius: 1,
        bgcolor: 'background.default',
      }}
    >
      {PRIORITIES.map(({ value, label }) => {
        const on = task.priority === value;
        return (
          <ButtonBase
            key={value}
            aria-pressed={on}
            onClick={() => update({ priority: value })}
            sx={{
              px: 1.5,
              py: 0.5,
              borderRadius: 1,
              typography: 'body2',
              color: on ? 'text.primary' : 'text.secondary',
              bgcolor: on ? 'background.paper' : 'transparent',
              boxShadow: on ? '0 1px 3px rgba(31, 42, 31, 0.12)' : 'none',
              transition: 'background-color 200ms, color 200ms',
              '&:hover': { color: 'text.primary' },
            }}
          >
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

function DueField({
  task,
  today,
  update,
}: {
  task: TaskRow;
  today: string;
  update: (d: TaskPatch) => void;
}) {
  const [dateAnchor, setDateAnchor] = useState<HTMLElement | null>(null);
  const [timeAnchor, setTimeAnchor] = useState<HTMLElement | null>(null);
  // A date being typed. The box reports a whole date after every part, so
  // "01" in December reads as last January; it waits here until finished.
  const [typed, setTyped] = useState<string | null>(null);
  const typing = useRef(false);
  const closeDate = () => {
    typing.current = false;
    setTyped(null);
    setDateAnchor(null);
  };
  const setDate = (dueDate: string | null) => {
    update(dueDate ? { dueDate } : { dueDate: null, dueTime: null });
    closeDate();
  };
  const finishTyping = () => {
    // A half-typed year (0020) is no date yet: leave the task's as it was.
    if (typed && typed >= '1900' && typed !== task.dueDate) setDate(typed);
    else closeDate();
  };
  return (
    <>
      <ButtonBase
        onClick={(e) => setDateAnchor(e.currentTarget)}
        aria-label="Change due date"
        sx={{
          typography: 'body2',
          color: task.dueDate ? 'text.primary' : 'text.secondary',
          borderRadius: 1,
        }}
      >
        {task.dueDate ? dueLabel(task.dueDate, today) : 'Someday'}
      </ButtonBase>
      {task.dueDate && (
        <ButtonBase
          onClick={(e) => setTimeAnchor(e.currentTarget)}
          sx={{
            ...linkSx,
            ...(task.dueTime && { color: 'text.primary' }),
            borderRadius: 1,
          }}
        >
          {task.dueTime ? timeLabel(task.dueTime) : 'Add a time'}
        </ButtonBase>
      )}

      <Popover
        open={!!dateAnchor}
        disableEnforceFocus={nativePickerNeedsLooseFocus}
        anchorEl={dateAnchor}
        onClose={(_, reason) =>
          reason === 'escapeKeyDown' ? closeDate() : finishTyping()
        }
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Stack spacing={1.5} sx={{ p: 2, width: 260 }}>
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant="outlined"
              onClick={() => setDate(today)}
            >
              Today
            </Button>
            <Button
              size="small"
              variant="outlined"
              onClick={() => setDate(addDays(today, 1))}
            >
              Tomorrow
            </Button>
            <Button
              size="small"
              variant="outlined"
              onClick={() => setDate(null)}
            >
              Someday
            </Button>
          </Stack>
          <TextField
            type="date"
            size="small"
            label="Pick a date"
            value={typed ?? task.dueDate ?? ''}
            onPointerDown={() => (typing.current = false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && typing.current) {
                e.preventDefault();
                finishTyping();
              } else if (
                /^([0-9]|Backspace|Delete|ArrowUp|ArrowDown)$/.test(e.key)
              )
                typing.current = true;
            }}
            onChange={(e) => {
              // Typed: wait for Enter or closing. Picked: save straight away.
              if (typing.current) setTyped(e.target.value);
              else if (e.target.value) setDate(e.target.value);
            }}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </Popover>

      <Popover
        open={!!timeAnchor}
        disableEnforceFocus={nativePickerNeedsLooseFocus}
        anchorEl={timeAnchor}
        onClose={() => setTimeAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Stack spacing={1.5} sx={{ p: 2, width: 220 }}>
          <TextField
            type="time"
            size="small"
            label="Time"
            autoFocus
            value={task.dueTime ?? ''}
            onChange={(e) => update({ dueTime: e.target.value || null })}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {task.dueTime && (
            <Button
              size="small"
              onClick={() => {
                update({ dueTime: null });
                setTimeAnchor(null);
              }}
            >
              Remove the time
            </Button>
          )}
        </Stack>
      </Popover>
    </>
  );
}

function SectionHeading({
  layout,
  children,
  aside,
}: {
  layout: Layout;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
    >
      {layout === 'page' ? (
        <Typography variant="h3" component="h2">
          {children}
        </Typography>
      ) : (
        <Typography variant="subtitle1" component="h3">
          {children}
        </Typography>
      )}
      {aside && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {aside}
        </Typography>
      )}
    </Stack>
  );
}

/** What the step list can do: saved at once, or held in a new task's draft. */
interface StepOps {
  add: (title: string, sortOrder: number) => void;
  update: (id: string, data: { title?: string; done?: boolean }) => void;
  remove: (id: string) => void;
  /** Saves the steps in this order of ids. */
  reorder: (ids: string[]) => void;
}

/** Steps only move up and down. */
const upAndDown: Modifier = ({ transform }) => ({ ...transform, x: 0 });

/** One step, dragged by its handle into a new place. */
function SortableStep({
  step: s,
  layout,
  size,
  ops,
}: {
  step: SubTaskRow;
  layout: Layout;
  size: number;
  ops: StepOps;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: s.id });
  return (
    <Stack
      component="li"
      ref={setNodeRef}
      direction="row"
      spacing={0.5}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      sx={{
        alignItems: 'center',
        py: layout === 'page' ? 0.5 : 0,
        position: 'relative',
        zIndex: isDragging ? 1 : undefined,
        bgcolor: isDragging ? 'background.paper' : undefined,
        boxShadow: isDragging ? '0 8px 24px rgba(31, 42, 31, 0.16)' : undefined,
        borderRadius: '8px',
        '&:hover .step-tool, &:focus-within .step-tool': { opacity: 1 },
      }}
    >
      <Box sx={{ ml: -1 }}>
        <RoundCheck
          size={size}
          checked={s.done}
          label={s.title}
          onChange={(v) => ops.update(s.id, { done: v })}
        />
      </Box>
      <InputBase
        key={`${s.id}-${s.version}`}
        defaultValue={s.title}
        onBlur={(e) => {
          const v = e.target.value.trim();
          if (!v) ops.remove(s.id);
          else if (v !== s.title) ops.update(s.id, { title: v });
        }}
        onKeyDown={(e) =>
          e.key === 'Enter' && (e.target as HTMLInputElement).blur()
        }
        inputProps={{ 'aria-label': 'Step' }}
        sx={{
          flex: 1,
          typography: layout === 'page' ? 'body1' : 'body2',
          color: s.done ? 'text.secondary' : 'text.primary',
        }}
      />
      <IconButton
        className="step-tool"
        size="small"
        aria-label={`Remove ${s.title}`}
        onClick={() => ops.remove(s.id)}
        sx={{ opacity: { xs: 1, md: 0 }, color: 'text.secondary' }}
      >
        <XIcon size={16} />
      </IconButton>
      <Box
        ref={setActivatorNodeRef}
        className="step-tool"
        {...attributes}
        {...listeners}
        aria-label={`Move ${s.title}`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          px: 0.5,
          alignSelf: 'stretch',
          color: 'text.secondary',
          cursor: isDragging ? 'grabbing' : 'grab',
          touchAction: 'none',
          opacity: { xs: 0.6, md: isDragging ? 1 : 0 },
          transition: 'opacity 150ms',
          borderRadius: '6px',
          '&:focus-visible': { outline: 2, outlineColor: 'primary.main' },
        }}
      >
        <DotsSixVerticalIcon size={16} weight="bold" />
      </Box>
    </Stack>
  );
}

function Subtasks({
  steps,
  layout,
  ops,
}: {
  steps: SubTaskRow[];
  layout: Layout;
  ops: StepOps;
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const size = layout === 'page' ? 24 : 20;
  const done = steps.filter((s) => s.done).length;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 3 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  // Shown at once while the new order saves.
  const [moving, setMoving] = useState<string[] | null>(null);
  const byId = new Map(steps.map((s) => [s.id, s]));
  const ids =
    moving &&
    moving.length === steps.length &&
    moving.every((id) => byId.has(id))
      ? moving
      : steps.map((s) => s.id);
  // Once the saved steps show the new order, follow them again.
  const saved = steps.map((s) => s.id).join();
  useEffect(() => {
    if (moving && moving.join() === saved) setMoving(null);
  }, [moving, saved]);
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const next = arrayMove(
      ids,
      ids.indexOf(String(active.id)),
      ids.indexOf(String(over.id)),
    );
    setMoving(next);
    ops.reorder(next);
  };
  const add = () => {
    if (title.trim()) {
      ops.add(title.trim(), (steps.at(-1)?.sortOrder ?? 0) + 1);
      setTitle('');
    } else setAdding(false);
  };
  return (
    <Stack spacing={1}>
      <SectionHeading
        layout={layout}
        aside={steps.length ? `${done} of ${steps.length}` : undefined}
      >
        Subtasks
      </SectionHeading>
      {steps.length > 0 && (
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            '& > li + li':
              layout === 'page'
                ? { borderTop: 1, borderColor: 'background.default' }
                : {},
          }}
        >
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[upAndDown]}
            onDragEnd={onDragEnd}
          >
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              {ids.map((id) => (
                <SortableStep
                  key={id}
                  step={byId.get(id)!}
                  layout={layout}
                  size={size}
                  ops={ops}
                />
              ))}
            </SortableContext>
          </DndContext>
        </Box>
      )}
      {adding ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <PlusIcon size={18} weight="light" color={sage.primaryText} />
          <InputBase
            autoFocus
            placeholder="Add a step"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') add();
              if (e.key === 'Escape') setAdding(false);
            }}
            onBlur={add}
            inputProps={{ 'aria-label': 'New step' }}
            sx={{ flex: 1, typography: 'body2' }}
          />
        </Stack>
      ) : (
        <ButtonBase
          onClick={() => setAdding(true)}
          sx={{
            ...linkSx,
            alignSelf: 'flex-start',
            gap: 1,
            py: 0.5,
            borderRadius: 1,
          }}
        >
          <PlusIcon size={18} weight="light" />
          Add a step
        </ButtonBase>
      )}
    </Stack>
  );
}

function Notes({
  task,
  layout,
  update,
}: {
  task: TaskRow;
  layout: Layout;
  update: (d: TaskPatch) => void;
}) {
  return (
    <Stack spacing={1}>
      <SectionHeading layout={layout}>Notes</SectionHeading>
      <RichTextField
        key={task.id}
        value={task.notes}
        onSave={(notes) => update({ notes })}
        placeholder="Anything worth remembering"
        label="Notes"
        sx={{ typography: layout === 'page' ? 'body1' : 'body2' }}
      />
    </Stack>
  );
}

/**
 * The task's tags as chips: tap one to see every task with it, or its ×
 * to take it off. "Add tags" opens the cloud of all your tags.
 */
function Tags({
  task,
  layout,
  update,
  creating,
}: {
  task: TaskRow;
  layout: Layout;
  update: (d: TaskPatch) => void;
  /** A new task isn't saved yet, so its chips don't leave the form. */
  creating?: boolean;
}) {
  const navigate = useNavigate();
  const tags = useTags();
  const [open, setOpen] = useState(false);
  const ids = tagIdsOf(task);
  const byId = new Map((tags ?? []).map((t) => [t.id, t]));
  // A tag deleted elsewhere drops out here before the task syncs again.
  const mine = ids.map((id) => byId.get(id)).filter((t) => !!t);
  const set = (next: string[]) => update({ tagIds: next });
  return (
    <Stack spacing={1.25}>
      <SectionHeading layout={layout}>Tags</SectionHeading>
      {mine.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {mine.map((t) => (
            <TagChip
              key={t.id}
              label={t.name}
              onClick={creating ? undefined : () => navigate(`/tags/${t.id}`)}
              onDelete={() => set(ids.filter((id) => id !== t.id))}
              deleteLabel={`Take off ${t.name}`}
            />
          ))}
        </Box>
      )}
      {open ? (
        <>
          <TagCloud
            autoFocus
            selected={ids}
            onAdd={(id) => set([...ids.filter((x) => x !== id), id])}
          />
          <ButtonBase
            onClick={() => setOpen(false)}
            sx={{
              ...linkSx,
              alignSelf: 'flex-start',
              py: 0.5,
              borderRadius: 1,
            }}
          >
            Done
          </ButtonBase>
        </>
      ) : (
        <ButtonBase
          onClick={() => setOpen(true)}
          sx={{
            ...linkSx,
            alignSelf: 'flex-start',
            gap: 1,
            py: 0.5,
            borderRadius: 1,
          }}
        >
          <PlusIcon size={18} weight="light" />
          {mine.length ? 'Add more tags' : 'Add tags'}
        </ButtonBase>
      )}
    </Stack>
  );
}

/**
 * The task form. Editing saves each change as you make it; a new task
 * keeps its changes in a draft until Add task.
 */
function TaskForm({
  task,
  steps,
  stepOps,
  update,
  layout,
  onClose,
  creating,
}: {
  task: TaskRow;
  steps: SubTaskRow[];
  stepOps: StepOps;
  update: (data: TaskPatch) => void;
  layout: Layout;
  onClose: () => void;
  /**
   * Set for a new task: the Add task button, and whether the category
   * shown is a guess from the title.
   */
  creating?: { onCreate: () => void; categorySuggested?: boolean };
}) {
  const { user } = useDevice();
  const actions = useTaskActions();
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [holdAnchor, setHoldAnchor] = useState<HTMLElement | null>(null);
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [seenTitle, setSeenTitle] = useState(task.title);
  if (task.title !== seenTitle) {
    setSeenTitle(task.title);
    setTitle(task.title);
  }
  const today = actions.today();
  const done = task.status === TaskStatus.Done;
  const held = task.status === TaskStatus.OnHold && !isBackFromHold(task);
  const repeat = describeRepeat(task);
  const liveGoal = useGoalOf(task);
  const page = layout === 'page';

  const saveTitle = () => {
    const v = title.trim();
    if (creating) return;
    if (v && v !== task.title) update({ title: v });
    else setTitle(task.title);
  };
  const canCreate = !!title.trim() && !!task.categoryId;
  // A new task that looks like one you have can bring that one back.
  const matches = useTaskMatchPicker({
    title: creating ? title : '',
    forDate: task.dueDate,
    onAddNew: () => creating?.onCreate(),
    onReused: onClose,
  });
  const create = () => canCreate && matches.submit();

  const fields = (
    <>
      <FieldRow label="Category">
        <CategoryField
          task={task}
          update={update}
          suggested={creating?.categorySuggested}
        />
      </FieldRow>
      <FieldRow label="Priority">
        <PriorityField task={task} update={update} />
      </FieldRow>
      <FieldRow label="Due">
        <DueField task={task} today={today} update={update} />
      </FieldRow>
      <FieldRow label="Repeat">
        <ButtonBase
          onClick={() => setRepeatOpen(true)}
          sx={{
            typography: 'body2',
            borderRadius: 1,
            textAlign: 'right',
            ...(repeat ? { color: 'text.primary' } : linkSx),
          }}
        >
          {repeat ?? 'Add a repeat'}
        </ButtonBase>
      </FieldRow>
      <FieldRow label="Goal">
        <GoalField task={task} update={update} />
      </FieldRow>
      {repeat && liveGoal && (
        <FieldRow label="Count per">
          <CountPerField task={task} update={update} />
        </FieldRow>
      )}
    </>
  );

  const heldNote = held && (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        bgcolor: sage.creamTint,
        color: sage.creamText,
        borderRadius: '20px',
        px: 2,
        py: 1.25,
      }}
    >
      <PauseIcon size={20} />
      <Typography variant="body2" sx={{ flex: 1, color: sage.ink }}>
        {task.holdUntil
          ? `On hold until ${holdLabel(task.holdUntil, user.timezone, today)}`
          : 'On hold, with no end date'}
      </Typography>
      <ButtonBase
        onClick={() => void actions.bringBack(task)}
        sx={{
          typography: 'body2',
          fontWeight: 500,
          color: sage.creamText,
          borderRadius: 1,
        }}
      >
        Bring back
      </ButtonBase>
    </Stack>
  );

  const titleRow = (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
      {/* The Stack resets child margins, so nudge with position. The 40px
          check button sits on the title's first 35px line; Newsreader's
          letters sit above that line's middle, so lift the check 4px to
          meet them. Stays top-aligned when the title wraps. */}
      <Box
        sx={{
          position: 'relative',
          top: '-4px',
          display: creating ? 'none' : 'block',
        }}
      >
        <RoundCheck
          checked={done}
          label={
            done ? `Mark ${task.title} not done` : `Mark ${task.title} done`
          }
          onChange={(v) =>
            v ? void actions.complete(task) : void actions.uncheck(task)
          }
        />
      </Box>
      <InputBase
        multiline
        value={title}
        onChange={(e) => {
          const v = e.target.value.replace(/\n/g, '');
          setTitle(v);
          if (creating) update({ title: v });
        }}
        onBlur={saveTitle}
        onKeyDown={(e) => {
          if (creating) matches.onKeyDown(e);
          if (e.key === 'Enter') {
            e.preventDefault();
            if (creating) create();
            else (e.target as HTMLTextAreaElement).blur();
          }
        }}
        autoFocus={!!creating}
        placeholder={creating ? 'What would you like to do?' : undefined}
        inputProps={{ 'aria-label': 'Title', maxLength: 300 }}
        sx={{
          flex: 1,
          fontFamily: (t) => t.typography.h2.fontFamily,
          fontSize: '1.75rem',
          lineHeight: 1.25,
          color: done ? 'text.secondary' : 'text.primary',
          textDecoration: done ? 'line-through' : 'none',
          p: 0,
          '& textarea': { textWrap: 'balance' },
        }}
      />
    </Stack>
  );

  const moreButton = (
    <IconButton
      aria-label="Task options"
      onClick={(e) => setMoreAnchor(e.currentTarget)}
      sx={{ color: page ? 'text.primary' : 'text.secondary' }}
    >
      <DotsThreeIcon size={page ? 24 : 20} weight="light" />
    </IconButton>
  );

  const footerSx = {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 1.5,
    ...(page
      ? {
          position: 'sticky',
          bottom: 0,
          bgcolor: 'rgba(255, 255, 255, 0.95)',
          borderTop: 1,
          borderColor: 'background.default',
          px: 2,
          pt: 1.5,
          pb: 'calc(12px + env(safe-area-inset-bottom))',
        }
      : { pt: 2, borderTop: 1, borderColor: 'background.default' }),
  } as const;
  const secondarySx = {
    minHeight: 48,
    color: 'text.primary',
    borderColor: 'rgba(122, 150, 119, 0.6)',
    bgcolor: 'background.paper',
  } as const;

  const footer = creating ? (
    <Box sx={footerSx}>
      <Button variant="outlined" onClick={onClose} sx={secondarySx}>
        Cancel
      </Button>
      <Button
        variant="contained"
        disabled={!canCreate}
        onClick={create}
        sx={{ minHeight: 48 }}
      >
        Add task
      </Button>
    </Box>
  ) : (
    !done && (
      <Box sx={footerSx}>
        <Button
          variant="outlined"
          onClick={() => {
            void actions.hold(task, HoldChoice.Tomorrow);
            onClose();
          }}
          sx={secondarySx}
        >
          Tomorrow
        </Button>
        <Button
          variant="contained"
          onClick={(e) => setHoldAnchor(e.currentTarget)}
          sx={{ minHeight: 48 }}
        >
          On Hold
        </Button>
      </Box>
    )
  );

  const menus = (
    <>
      <Menu
        anchorEl={moreAnchor}
        open={!!moreAnchor}
        onClose={() => setMoreAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <MenuItem
          onClick={() => {
            setMoreAnchor(null);
            setConfirmArchive(true);
          }}
        >
          <ListItemIcon>
            <ArchiveIcon size={18} weight="light" />
          </ListItemIcon>
          Move to Archive
        </MenuItem>
      </Menu>
      <ConfirmDialog
        open={confirmArchive}
        title="Move to Archive?"
        confirm="Archive"
        onConfirm={() => {
          void actions.remove(task);
          onClose();
        }}
        onClose={() => setConfirmArchive(false)}
      >
        “{task.title}” will rest in the Archive for {ARCHIVE_DAYS} days. You can
        restore it from Settings until then.
      </ConfirmDialog>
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
    </>
  );

  if (!page) {
    return (
      <Stack
        sx={{ height: '100%', p: 3, gap: 3, justifyContent: 'space-between' }}
      >
        <Stack spacing={3} sx={{ overflowY: 'auto', mx: -3, px: 3 }}>
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Typography variant="body2" color="text.secondary">
              {creating ? 'New task' : 'Task details'}
            </Typography>
            <Stack direction="row" sx={{ mr: -1 }}>
              {!creating && moreButton}
              <IconButton
                aria-label="Close details"
                onClick={onClose}
                sx={{ color: 'text.secondary' }}
              >
                <XIcon size={20} weight="light" />
              </IconButton>
            </Stack>
          </Stack>
          {titleRow}
          {matches.list}
          {heldNote}
          <Box
            component="section"
            aria-label="Fields"
            sx={{
              borderTop: 1,
              borderBottom: 1,
              borderColor: 'background.default',
              '& > * + *': { borderTop: 1, borderColor: 'background.default' },
            }}
          >
            {fields}
          </Box>
          <Tags
            task={task}
            layout="panel"
            update={update}
            creating={!!creating}
          />
          <Subtasks steps={steps} layout="panel" ops={stepOps} />
          <Notes task={task} layout="panel" update={update} />
        </Stack>
        {footer}
        {menus}
      </Stack>
    );
  }

  const cardSx = { p: 2, borderRadius: '20px' } as const;
  return (
    <Box
      sx={{
        minHeight: '100%',
        bgcolor: 'background.default',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Stack
        direction="row"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1,
          bgcolor: 'rgba(231, 239, 226, 0.95)',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 1,
          py: 1,
        }}
      >
        <IconButton
          aria-label="Back"
          onClick={onClose}
          sx={{ color: 'text.primary' }}
        >
          <ArrowLeftIcon size={24} weight="light" />
        </IconButton>
        {creating ? (
          <Typography variant="body2" color="text.secondary" sx={{ pr: 1.5 }}>
            New task
          </Typography>
        ) : (
          moreButton
        )}
      </Stack>
      <Stack spacing={2} sx={{ flex: 1, px: 2, pt: 0.5, pb: 3 }}>
        <Box sx={{ px: 0.5 }}>{titleRow}</Box>
        {matches.list}
        {heldNote}
        <Card
          component="section"
          aria-label="Task details"
          sx={{
            ...cardSx,
            py: 0.75,
            '& > * + *': { borderTop: 1, borderColor: 'background.default' },
          }}
        >
          {fields}
        </Card>
        <Card sx={cardSx}>
          <Tags
            task={task}
            layout="page"
            update={update}
            creating={!!creating}
          />
        </Card>
        <Card sx={cardSx}>
          <Subtasks steps={steps} layout="page" ops={stepOps} />
        </Card>
        <Card sx={cardSx}>
          <Notes task={task} layout="page" update={update} />
        </Card>
      </Stack>
      {footer}
      {menus}
    </Box>
  );
}

function EditTask({
  task,
  layout,
  onClose,
}: {
  task: TaskRow;
  layout: Layout;
  onClose: () => void;
}) {
  const actions = useTaskActions();
  const steps = useSubTasks(task.id) ?? [];
  return (
    <TaskForm
      task={task}
      steps={steps}
      layout={layout}
      onClose={onClose}
      update={(data) => void actions.update(task.id, data)}
      stepOps={{
        add: (title, sortOrder) =>
          void actions.addStep(task.id, title, sortOrder),
        update: (id, data) => void actions.updateStep(id, data),
        remove: (id) => void actions.removeStep(id),
        reorder: (ids) => void actions.reorderSteps(steps, ids),
      }}
    />
  );
}

/** The same form, for a task that doesn't exist yet. */
function NewTask({
  layout,
  categoryId,
  goalId,
  someday,
  onClose,
  onCreated,
}: {
  layout: Layout;
  categoryId: string | null;
  goalId: string | null;
  someday: boolean;
  onClose: () => void;
  onCreated: (task: TaskRow) => void;
}) {
  const actions = useTaskActions();
  const categories = useCategories() ?? [];
  const guesser = useCategoryGuesser();
  /**
   * Chosen by hand (or opened from a category): the guess never moves
   * it. Until then the category follows the title as you type.
   */
  const [picked, setPicked] = useState(!!categoryId);
  const [draft, setDraft] = useState<TaskRow>(() => {
    const now = new Date().toISOString();
    return {
      ...blankTask(),
      id: crypto.randomUUID(),
      categoryId: categoryId ?? localStorage.getItem(LAST_CATEGORY) ?? '',
      goalId,
      dueDate: someday ? null : actions.today(),
      createdAt: now,
      updatedAt: now,
    };
  });
  const [steps, setSteps] = useState<SubTaskRow[]>([]);
  // Fall back to the first category once they've loaded.
  const fallback = categories.some((c) => c.id === draft.categoryId)
    ? null
    : categories[0]?.id;
  if (fallback && fallback !== draft.categoryId)
    setDraft((d) => ({ ...d, categoryId: fallback }));
  const guess = useMemo(
    () => (picked ? null : guesser.guess(draft.title)),
    [picked, guesser, draft.title],
  );
  const shown = guess ? { ...draft, categoryId: guess } : draft;

  return (
    <TaskForm
      task={shown}
      steps={steps}
      layout={layout}
      onClose={onClose}
      update={(data) => {
        if (data.categoryId !== undefined) setPicked(true);
        setDraft((d) => ({ ...d, ...data }));
      }}
      stepOps={{
        add: (title, sortOrder) =>
          setSteps((list) => [
            ...list,
            {
              id: crypto.randomUUID(),
              taskId: draft.id,
              title,
              done: false,
              doneOn: null,
              sortOrder,
              version: 0,
            },
          ]),
        update: (id, data) =>
          setSteps((list) =>
            list.map((st) => (st.id === id ? { ...st, ...data } : st)),
          ),
        remove: (id) => setSteps((list) => list.filter((st) => st.id !== id)),
        reorder: (ids) =>
          setSteps((list) =>
            ids.map((id, i) => ({
              ...list.find((st) => st.id === id)!,
              sortOrder: i + 1,
            })),
          ),
      }}
      creating={{
        categorySuggested: !!guess,
        onCreate: () => {
          const task = { ...shown, title: shown.title.trim() };
          localStorage.setItem(LAST_CATEGORY, task.categoryId);
          void actions.createTask(task, steps);
          onCreated(task);
        },
      }}
    />
  );
}

const PANE_WIDTH_KEY = 'sage.taskPaneWidth';

/**
 * The task in ?task=id, or a new one at ?task=new. From 900px wide
 * (landscape iPad and desktop) it is a resizable pane beside the page,
 * which gives up its width; on a phone or portrait tablet it is its own
 * full-screen page. Creating and editing share one form. AppShell renders
 * this as the last item of its row so the pane sits in the layout.
 */
export function TaskDetailHost() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const { openId, open, newIn, newGoal, newSomeday } = useOpenTask();
  const creating = openId === NEW_TASK;
  const task = useTask(creating ? null : openId);
  const toast = useToast();
  const today = useTaskActions().today();
  const close = () => open(null);
  const isOpen = creating || (!!openId && task !== null);
  const body = (layout: Layout) =>
    creating ? (
      <NewTask
        key={`new-${newIn}-${newGoal}`}
        layout={layout}
        categoryId={newIn}
        goalId={newGoal}
        someday={newSomeday}
        onClose={close}
        onCreated={(t) => {
          close();
          toast({
            message:
              t.dueDate === today
                ? `Added “${t.title}” to your plan today`
                : `Added “${t.title}”`,
            action: { label: 'Open', onClick: () => open(t.id) },
          });
        }}
      />
    ) : task ? (
      <EditTask key={task.id} task={task} layout={layout} onClose={close} />
    ) : (
      <Box />
    );

  // While the pane slides away, keep showing the task it had.
  const lastPanel = useRef<ReactNode>(null);
  const panelBody = isOpen ? body('panel') : lastPanel.current;
  useEffect(() => {
    if (isOpen) lastPanel.current = panelBody;
  });

  return (
    <>
      {wide ? (
        <ResizablePane
          open={isOpen}
          storageKey={PANE_WIDTH_KEY}
          label="Task details"
        >
          {panelBody}
        </ResizablePane>
      ) : (
        <Dialog
          fullScreen
          open={isOpen}
          onClose={close}
          slotProps={{ paper: { sx: { bgcolor: 'background.default' } } }}
        >
          {body('page')}
        </Dialog>
      )}
    </>
  );
}
