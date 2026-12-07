import {
  Box,
  Button,
  ButtonBase,
  Card,
  Dialog,
  Drawer,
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
  ArchiveIcon,
  ArrowLeftIcon,
  ArrowsClockwiseIcon,
  DotsThreeIcon,
  FlagIcon,
  FolderSimpleIcon,
  LeafIcon,
  PauseIcon,
  PlusIcon,
  SunIcon,
  XIcon,
  type Icon,
} from '@phosphor-icons/react';
import {
  addDays,
  DEFAULT_AFFIRMATIONS,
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
import { categoryLook } from '../lib/categoryLook';
import { useDevice } from '../lib/device';
import { dueLabel, holdLabel, timeLabel } from '../lib/dueLabel';
import {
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

const PANEL_WIDTH = 400;

/** Desktop: a white side panel. Phone: a page of white cards on sage. */
type Layout = 'panel' | 'page';

const ENCOURAGEMENTS = DEFAULT_AFFIRMATIONS.filter(
  (a) => a.bucket === 'encouragement',
).map((a) => a.text);

/** The same kind words for the same task, so it doesn't flicker. */
function encouragementFor(id: string) {
  let n = 0;
  for (const ch of id) n = (n * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    ENCOURAGEMENTS[n % ENCOURAGEMENTS.length] ??
    'One small step is still a step.'
  );
}

/** Small links inside field rows, in the deep sage text shade. */
const linkSx = {
  typography: 'body2',
  color: sage.primaryText,
  '&:hover': { color: 'text.primary' },
} as const;

function FieldRow({
  icon: Glyph,
  label,
  children,
}: {
  icon: Icon;
  label: string;
  children: ReactNode;
}) {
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
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', color: 'text.secondary', flexShrink: 0 }}
      >
        <Glyph size={20} weight="light" />
        <Typography variant="body2">{label}</Typography>
      </Stack>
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
}: {
  task: TaskRow;
  update: (d: TaskPatch) => void;
}) {
  const categories = useCategories() ?? [];
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = categories.find((c) => c.id === task.categoryId);
  const look = categoryLook(current?.color);
  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={`Category: ${current?.name ?? 'none'}. Change`}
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
              <CategoryIcon
                name={c.icon}
                size={18}
                color={categoryLook(c.color).text}
              />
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
  const setDate = (dueDate: string | null) => {
    update(dueDate ? { dueDate } : { dueDate: null, dueTime: null });
    setDateAnchor(null);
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
        anchorEl={dateAnchor}
        onClose={() => setDateAnchor(null)}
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
            value={task.dueDate ?? ''}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </Popover>

      <Popover
        open={!!timeAnchor}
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

function Subtasks({
  task,
  steps,
  layout,
}: {
  task: TaskRow;
  steps: SubTaskRow[];
  layout: Layout;
}) {
  const actions = useTaskActions();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const size = layout === 'page' ? 24 : 20;
  const done = steps.filter((s) => s.done).length;
  const add = () => {
    if (title.trim()) {
      void actions.addStep(task.id, title, (steps.at(-1)?.sortOrder ?? 0) + 1);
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
          {steps.map((s) => (
            <Stack
              component="li"
              key={s.id}
              direction="row"
              spacing={0.5}
              sx={{
                alignItems: 'center',
                py: layout === 'page' ? 0.5 : 0,
                '&:hover .remove, &:focus-within .remove': { opacity: 1 },
              }}
            >
              <Box sx={{ ml: -1 }}>
                <RoundCheck
                  size={size}
                  checked={s.done}
                  label={s.title}
                  onChange={(v) => void actions.updateStep(s.id, { done: v })}
                />
              </Box>
              <InputBase
                key={`${s.id}-${s.version}`}
                defaultValue={s.title}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (!v) void actions.removeStep(s.id);
                  else if (v !== s.title)
                    void actions.updateStep(s.id, { title: v });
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
                className="remove"
                size="small"
                aria-label={`Remove ${s.title}`}
                onClick={() => void actions.removeStep(s.id)}
                sx={{ opacity: { xs: 1, md: 0 }, color: 'text.secondary' }}
              >
                <XIcon size={16} />
              </IconButton>
            </Stack>
          ))}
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
  const value = task.notes ?? '';
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  // Another device changed it: show theirs.
  if (value !== seen) {
    setSeen(value);
    setDraft(value);
  }
  return (
    <Stack spacing={1}>
      <SectionHeading layout={layout}>Notes</SectionHeading>
      <InputBase
        multiline
        minRows={layout === 'page' ? 3 : 2}
        value={draft}
        placeholder="Anything worth remembering"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() =>
          draft !== value && update({ notes: draft.trim() ? draft : null })
        }
        inputProps={{ 'aria-label': 'Notes' }}
        sx={{
          typography: layout === 'page' ? 'body1' : 'body2',
          color: 'text.secondary',
          '&.Mui-focused': { color: 'text.primary' },
          ...(layout === 'panel' && {
            bgcolor: 'rgba(231, 239, 226, 0.6)',
            borderRadius: 1,
            p: 1.5,
          }),
        }}
      />
    </Stack>
  );
}

function Detail({
  task,
  layout,
  onClose,
}: {
  task: TaskRow;
  layout: Layout;
  onClose: () => void;
}) {
  const { user } = useDevice();
  const actions = useTaskActions();
  const steps = useSubTasks(task.id) ?? [];
  const [repeatOpen, setRepeatOpen] = useState(false);
  const [holdAnchor, setHoldAnchor] = useState<HTMLElement | null>(null);
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);
  const [title, setTitle] = useState(task.title);
  const [seenTitle, setSeenTitle] = useState(task.title);
  if (task.title !== seenTitle) {
    setSeenTitle(task.title);
    setTitle(task.title);
  }
  const today = actions.today();
  const update = (data: TaskPatch) => void actions.update(task.id, data);
  const done = task.status === TaskStatus.Done;
  const held = task.status === TaskStatus.OnHold && !isBackFromHold(task);
  const repeat = describeRepeat(task);
  const page = layout === 'page';

  const saveTitle = () => {
    const v = title.trim();
    if (v && v !== task.title) update({ title: v });
    else setTitle(task.title);
  };

  const fields = (
    <>
      <FieldRow icon={FolderSimpleIcon} label="Category">
        <CategoryField task={task} update={update} />
      </FieldRow>
      <FieldRow icon={FlagIcon} label="Priority">
        <PriorityField task={task} update={update} />
      </FieldRow>
      <FieldRow icon={SunIcon} label="Due">
        <DueField task={task} today={today} update={update} />
      </FieldRow>
      <FieldRow icon={ArrowsClockwiseIcon} label="Repeat">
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
      <Box sx={{ ml: -1, mt: page ? 0.25 : 0 }}>
        <RoundCheck
          checked={done}
          label={
            done ? `Mark ${task.title} not done` : `Mark ${task.title} done`
          }
          onChange={(v) =>
            v
              ? void actions.complete(task)
              : update({ status: TaskStatus.Open, completedAt: null })
          }
        />
      </Box>
      <InputBase
        multiline
        value={title}
        onChange={(e) => setTitle(e.target.value.replace(/\n/g, ''))}
        onBlur={saveTitle}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            (e.target as HTMLTextAreaElement).blur();
          }
        }}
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

  const footer = !done && (
    <Box
      sx={{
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
      }}
    >
      <Button
        variant="outlined"
        onClick={() => {
          void actions.hold(task, HoldChoice.Tomorrow);
          onClose();
        }}
        sx={{
          minHeight: 48,
          color: 'text.primary',
          borderColor: 'rgba(122, 150, 119, 0.6)',
          bgcolor: 'background.paper',
        }}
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
            void actions.remove(task);
            onClose();
          }}
        >
          <ListItemIcon>
            <ArchiveIcon size={18} weight="light" />
          </ListItemIcon>
          Move to Archive
        </MenuItem>
      </Menu>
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
              Task details
            </Typography>
            <Stack direction="row" sx={{ mr: -1 }}>
              {moreButton}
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
          <Subtasks task={task} steps={steps} layout="panel" />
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
        {moreButton}
      </Stack>
      <Stack spacing={2} sx={{ flex: 1, px: 2, pt: 0.5, pb: 3 }}>
        <Box sx={{ px: 0.5 }}>{titleRow}</Box>
        {heldNote}
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            alignItems: 'center',
            bgcolor: sage.blueTint,
            color: sage.blueText,
            borderLeft: 4,
            borderColor: sage.blueText,
            borderRadius: '20px',
            p: 2,
          }}
        >
          <LeafIcon size={20} weight="light" />
          <Typography sx={{ color: sage.ink, textWrap: 'pretty' }}>
            {encouragementFor(task.id)}
          </Typography>
        </Stack>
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
          <Subtasks task={task} steps={steps} layout="page" />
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

/**
 * The task in ?task=id: a white panel on the right on wide screens, its own
 * page on a phone.
 */
export function TaskDetailHost() {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));
  const { openId, open } = useOpenTask();
  const task = useTask(openId);
  const close = () => open(null);
  const isOpen = !!openId && task !== null;
  const body = (layout: Layout) =>
    task ? (
      <Detail key={task.id} task={task} layout={layout} onClose={close} />
    ) : (
      <Box />
    );

  return wide ? (
    <Drawer
      anchor="right"
      open={isOpen}
      onClose={close}
      slotProps={{
        paper: {
          sx: {
            width: PANEL_WIDTH,
            borderRadius: 0,
            boxShadow: 'none',
            borderLeft: 1,
            borderColor: 'background.default',
          },
        },
      }}
    >
      {body('panel')}
    </Drawer>
  ) : (
    <Dialog
      fullScreen
      open={isOpen}
      onClose={close}
      slotProps={{ paper: { sx: { bgcolor: 'background.default' } } }}
    >
      {body('page')}
    </Dialog>
  );
}
