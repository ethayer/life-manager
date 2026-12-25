import {
  Autocomplete,
  Box,
  Button,
  ButtonBase,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  ArchiveIcon,
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  DotsThreeIcon,
  LinkSimpleIcon,
  PauseIcon,
  PencilSimpleIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import {
  ARCHIVE_DAYS,
  byGoalOrder,
  COUNT_PER_LABELS,
  GoalStatus,
  GoalTaskView,
  type GoalRow,
  goalProgress,
  type HoldChoice,
  isGoalHeld,
  isHeld,
  type IsoDate,
  listView,
  Priority,
  readyToAchieve,
  type TaskRow as Task,
  TaskStatus,
} from '@sage/shared';
import { type ReactNode, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AffirmationCard } from '../components/AffirmationCard';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NothingHere } from '../components/CategoryTaskGroups';
import { GoalDialog } from '../components/GoalDialog';
import { GoalOrderList } from '../components/GoalOrderList';
import { GoalRing, progressWords } from '../components/GoalRing';
import { PillSwitch } from '../components/PillSwitch';
import { HoldMenu } from '../components/HoldMenu';
import { InlineDate } from '../components/InlineDate';
import { PageTitle } from '../components/PageTitle';
import { RichTextView } from '../components/richText/RichTextView';
import { GroupHeading } from '../components/TaskGroup';
import { TaskRow } from '../components/TaskRow';
import { useDevice, useNow } from '../lib/device';
import { holdLabel } from '../lib/dueLabel';
import { useGoalCompletions, useGoals } from '../lib/goals';
import { useKindPick } from '../lib/kindWords';
import { useQuickAdd } from '../lib/quickAdd';
import {
  useCategories,
  useOpenTask,
  useStepCounts,
  useTaskActions,
  useTasks,
} from '../lib/useTaskData';
import { sage } from '../theme/tokens';

const DUE_GROUPS = [
  { key: 'today', title: 'Today' },
  { key: 'upcoming', title: 'Upcoming' },
  { key: 'someday', title: 'Someday' },
] as const;

const PRIORITY_GROUPS = [
  { key: Priority.High, title: 'High' },
  { key: Priority.Medium, title: 'Medium' },
  { key: Priority.Low, title: 'Low' },
] as const;

const VIEWS = [
  { value: GoalTaskView.MyOrder, label: 'My order' },
  { value: GoalTaskView.Due, label: 'Due' },
  { value: GoalTaskView.Priority, label: 'Priority' },
  { value: GoalTaskView.Category, label: 'Category' },
] as const;

/** "Not yet" on the achieved question, remembered per goal until it changes. */
const notYetKey = (id: string) => `sage.goalNotYet.${id}`;

/**
 * One goal: why it matters, its ring, and every task on it with its due
 * date changeable in place. Repeating tasks say how often they were done
 * this week (or month, or year). Held tasks rest in On Hold at the bottom.
 */
export function GoalScreen() {
  const { id } = useParams();
  const goals = useGoals();
  const tasks = useTasks();
  const completions = useGoalCompletions();
  const categories = useCategories();
  const actions = useTaskActions();
  const steps = useStepCounts();
  const { open } = useOpenTask();
  const { user } = useDevice();
  const quickAdd = useQuickAdd();
  const navigate = useNavigate();
  const now = useNow();
  const today = actions.today();
  const goal = goals?.find((g) => g.id === id);

  const [editing, setEditing] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const [holdAnchor, setHoldAnchor] = useState<HTMLElement | null>(null);
  const [holdAsk, setHoldAsk] = useState<
    HoldChoice | IsoDate | null | undefined
  >(undefined);
  const [backAsk, setBackAsk] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [notYet, setNotYet] = useState(() =>
    id ? localStorage.getItem(notYetKey(id)) : null,
  );
  const header = useKindPick('goalHeader', {
    categoryId: goal?.categoryId ?? null,
  });

  const mine = useMemo(
    () => (tasks ?? []).filter((t) => t.goalId === id),
    [tasks, id],
  );
  const dueView = useMemo(() => listView(mine, today, now), [mine, today, now]);
  // Still to do and not resting: every view but On Hold and Done.
  const todo = useMemo(
    () =>
      mine.filter(
        (t) => !t.deletedAt && t.status !== TaskStatus.Done && !isHeld(t, now),
      ),
    [mine, now],
  );
  const finished = mine.filter((t) => t.status === TaskStatus.Done);
  const categoryById = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );

  if (!goals || !tasks || !completions || !categories) return null;
  if (!goal)
    return (
      <Stack spacing={2}>
        <Typography variant="h2">This goal isn’t here</Typography>
        <Button component={Link} to="/goals" sx={{ alignSelf: 'flex-start' }}>
          Back to Goals
        </Button>
      </Stack>
    );

  const progress = goalProgress(
    goal.id,
    tasks,
    completions,
    today,
    user.timezone,
    now,
  );
  const timesById = new Map(progress.repeats.map((r) => [r.task.id, r]));
  const held = isGoalHeld(goal, now);
  const view = goal.taskView ?? GoalTaskView.MyOrder;
  const achieved = goal.status === GoalStatus.Achieved;
  // Tasks still to do (and not resting) are the ones a hold could take along.
  const holdable = mine.filter(
    (t) => t.status !== TaskStatus.Done && !isHeld(t, now),
  );
  // Tasks held together with the goal share its return time.
  const heldWithIt = mine.filter(
    (t) =>
      t.status === TaskStatus.OnHold &&
      isHeld(t, now) &&
      t.holdUntil === goal.holdUntil,
  );
  const progressKey = `${progress.done}/${progress.total}`;
  const askAchieved =
    !achieved && !held && readyToAchieve(progress) && notYet !== progressKey;

  const holdGoal = (until: HoldChoice | IsoDate | null) => {
    if (holdable.length) setHoldAsk(until);
    else void actions.holdGoal(goal, until);
  };
  const bringBack = () => {
    if (heldWithIt.length) setBackAsk(true);
    else void actions.bringBackGoal(goal);
  };

  const rowProps = (t: Task, done = false) => {
    const times = timesById.get(t.id);
    return {
      category: categoryById.get(t.categoryId),
      today,
      steps: steps.get(t.id),
      showDate: false,
      // The category view's headings already say it.
      showCategory: view !== 'category' && t.categoryId !== goal.categoryId,
      showGoal: false,
      done,
      onToggle: () => void (done ? actions.uncheck(t) : actions.complete(t)),
      onOpen: () => open(t.id),
      below: times && (
        <Typography variant="caption" color="text.secondary">
          {timesWords(times.times)} {COUNT_PER_LABELS[times.per]}
        </Typography>
      ),
      trailing: !done && (
        <InlineDate
          value={t.dueDate}
          today={today}
          title={t.title}
          onChange={(dueDate) => void actions.update(t.id, { dueDate })}
        />
      ),
    };
  };
  const row = (t: Task, done = false) => (
    <TaskRow task={t} {...rowProps(t, done)} />
  );
  const card = (key: string, title: string | null, list: Task[]) =>
    list.length > 0 && (
      <Stack key={key} spacing={1.5}>
        {title && <GroupHeading title={title} count={list.length} />}
        <Card>
          {list.map((t, i) => (
            <Box key={t.id}>
              {i > 0 && <Divider sx={{ ml: 7 }} />}
              {row(t)}
            </Box>
          ))}
        </Card>
      </Stack>
    );

  return (
    <Stack spacing={4}>
      <Stack spacing={2}>
        <IconButton
          component={Link}
          to="/goals"
          aria-label="Back to Goals"
          sx={{ alignSelf: 'flex-start', ml: -1 }}
        >
          <ArrowLeftIcon size={22} />
        </IconButton>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <GoalRing done={progress.done} total={progress.total} size={56} />
          <PageTitle mark={false} sx={{ flex: 1, minWidth: 0 }}>
            {goal.title}
          </PageTitle>
          <Button
            variant="outlined"
            startIcon={<PencilSimpleIcon size={18} />}
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>
          <IconButton
            aria-label="Goal options"
            onClick={(e) => setMenu(e.currentTarget)}
          >
            <DotsThreeIcon size={22} weight="bold" />
          </IconButton>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {progressWords(progress.done, progress.total)}
          {categoryById.get(goal.categoryId) &&
            ` · ${categoryById.get(goal.categoryId)!.name}`}
        </Typography>

        {held && (
          <Banner
            icon={<PauseIcon size={20} />}
            action={{ label: 'Bring back', onClick: bringBack }}
          >
            {goal.holdUntil
              ? `On hold until ${holdLabel(goal.holdUntil, user.timezone, today)}`
              : 'On hold, with no end date'}
          </Banner>
        )}
        {achieved && (
          <Banner
            icon={<CheckCircleIcon size={20} />}
            action={{
              label: 'Not yet',
              onClick: () => void actions.setAchieved(goal, false),
            }}
          >
            Achieved. Well done.
          </Banner>
        )}
        {askAchieved && (
          <Card sx={{ p: 2.5, borderRadius: '20px' }}>
            <Typography sx={{ mb: 1.5 }}>
              Everything on this goal is done. Mark it as achieved?
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button
                variant="contained"
                onClick={() => void actions.setAchieved(goal, true)}
              >
                Mark as achieved
              </Button>
              <Button
                onClick={() => {
                  localStorage.setItem(notYetKey(goal.id), progressKey);
                  setNotYet(progressKey);
                }}
              >
                Not yet
              </Button>
            </Stack>
          </Card>
        )}

        {header && !askAchieved && (
          <AffirmationCard n={0} iconName={header.icon}>
            {header.text}
          </AffirmationCard>
        )}
        {goal.why && (
          <Typography
            sx={{
              typography: 'h6',
              fontFamily: 'Newsreader, serif',
              fontWeight: 400,
              color: 'text.secondary',
            }}
          >
            {goal.why}
          </Typography>
        )}
        {goal.notes && (
          <Card component="section" aria-label="Notes" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" component="h2" sx={{ mb: 1 }}>
              Notes
            </Typography>
            <RichTextView value={goal.notes} sx={{ typography: 'body2' }} />
          </Card>
        )}
      </Stack>

      {mine.length === 0 && (
        <NothingHere>
          No tasks on this goal yet. Add the first small step, or attach one you
          already have.
        </NothingHere>
      )}

      {mine.length > 0 && (
        <PillSwitch
          value={view}
          options={VIEWS}
          onChange={(v) => void actions.setGoalView(goal.id, v)}
          label="Show this goal's tasks by"
        />
      )}

      {view === GoalTaskView.MyOrder && todo.length > 0 && (
        <GoalOrderList
          tasks={[...todo].sort(byGoalOrder)}
          rowProps={(t) => rowProps(t)}
          onReorder={(ids) =>
            actions.reorderGoalTasks(
              ids,
              new Map(todo.map((t) => [t.id, t.goalSortOrder ?? null])),
            )
          }
        />
      )}
      {view === GoalTaskView.Due &&
        DUE_GROUPS.map(({ key, title }) => card(key, title, dueView[key]))}
      {view === GoalTaskView.Priority &&
        PRIORITY_GROUPS.map(({ key, title }) =>
          card(
            key,
            title,
            todo.filter((t) => t.priority === key).sort(byGoalOrder),
          ),
        )}
      {view === GoalTaskView.Category &&
        categories
          .filter((c) => todo.some((t) => t.categoryId === c.id))
          .map((c) =>
            card(
              c.id,
              c.name,
              todo.filter((t) => t.categoryId === c.id).sort(byGoalOrder),
            ),
          )}
      {view === GoalTaskView.Category &&
        card(
          'none',
          'No category',
          todo.filter((t) => !categoryById.has(t.categoryId)),
        )}
      {card('onHold', 'On Hold', dueView.onHold)}

      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button
          variant="contained"
          startIcon={<PlusIcon size={18} />}
          onClick={() =>
            quickAdd({
              categoryId: goal.categoryId,
              goalId: goal.id,
              someday: true,
            })
          }
        >
          Add a task
        </Button>
        <Button
          variant="outlined"
          startIcon={<LinkSimpleIcon size={18} />}
          onClick={() => setAttaching(true)}
        >
          Attach a task
        </Button>
      </Stack>

      {finished.length > 0 && (
        <Stack spacing={1.5} sx={{ opacity: 0.8 }}>
          <GroupHeading title="Done" count={finished.length} />
          <Card>
            {finished.map((t, i) => (
              <Box key={t.id}>
                {i > 0 && <Divider sx={{ ml: 7 }} />}
                {row(t, true)}
              </Box>
            ))}
          </Card>
        </Stack>
      )}

      <Menu
        anchorEl={menu}
        open={!!menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {held ? (
          <MenuItem
            onClick={() => {
              setMenu(null);
              bringBack();
            }}
          >
            <ListItemIcon>
              <ArrowCounterClockwiseIcon size={18} />
            </ListItemIcon>
            Bring back
          </MenuItem>
        ) : (
          !achieved && (
            <MenuItem
              onClick={(e) => {
                setHoldAnchor(menu ?? e.currentTarget);
                setMenu(null);
              }}
            >
              <ListItemIcon>
                <PauseIcon size={18} />
              </ListItemIcon>
              Put on hold
            </MenuItem>
          )
        )}
        <MenuItem
          onClick={() => {
            setMenu(null);
            void actions.setAchieved(goal, !achieved);
          }}
        >
          <ListItemIcon>
            <CheckCircleIcon size={18} />
          </ListItemIcon>
          {achieved ? 'Still working on it' : 'Mark as achieved'}
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            setMenu(null);
            setConfirmArchive(true);
          }}
        >
          <ListItemIcon>
            <ArchiveIcon size={18} />
          </ListItemIcon>
          Move to Archive
        </MenuItem>
      </Menu>

      <HoldMenu
        anchor={holdAnchor}
        onPick={holdGoal}
        onClose={() => setHoldAnchor(null)}
      />

      <Dialog
        open={holdAsk !== undefined}
        onClose={() => setHoldAsk(undefined)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Hold its tasks too?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {holdable.length === 1
              ? 'This goal has 1 open task. It can rest with the goal, or stay on your lists.'
              : `This goal has ${holdable.length} open tasks. They can rest with the goal, or stay on your lists.`}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              void actions.holdGoal(goal, holdAsk ?? null);
              setHoldAsk(undefined);
            }}
          >
            Just the goal
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              void actions.holdGoal(goal, holdAsk ?? null, holdable);
              setHoldAsk(undefined);
            }}
          >
            Hold tasks too
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={backAsk}
        onClose={() => setBackAsk(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Bring back its tasks too?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {heldWithIt.length === 1
              ? '1 task went on hold with this goal.'
              : `${heldWithIt.length} tasks went on hold with this goal.`}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              void actions.bringBackGoal(goal);
              setBackAsk(false);
            }}
          >
            Just the goal
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              void actions.bringBackGoal(goal, heldWithIt);
              setBackAsk(false);
            }}
          >
            Bring back tasks too
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        open={confirmArchive}
        title="Move to Archive?"
        confirm="Archive"
        onConfirm={() => {
          void actions.removeGoal(goal.id);
          navigate('/goals');
        }}
        onClose={() => setConfirmArchive(false)}
      >
        “{goal.title}” will rest in the Archive for {ARCHIVE_DAYS} days. Its
        tasks stay on your lists, and come back to the goal if you restore it.
      </ConfirmDialog>

      {editing && (
        <GoalDialog
          goal={goal}
          onClose={() => setEditing(false)}
          onSave={(draft) => void actions.updateGoal(goal.id, draft)}
        />
      )}
      {attaching && (
        <AttachTaskDialog
          goal={goal}
          tasks={tasks}
          onClose={() => setAttaching(false)}
          onAttach={(t) => void actions.setGoal(t.id, goal.id)}
        />
      )}
    </Stack>
  );
}

const timesWords = (n: number) =>
  n === 0 ? 'Not yet' : n === 1 ? 'Once' : n === 2 ? 'Twice' : `${n} times`;

/** A soft note under the title, such as On hold, with one action. */
function Banner({
  icon,
  children,
  action,
}: {
  icon: ReactNode;
  children: ReactNode;
  action: { label: string; onClick: () => void };
}) {
  return (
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
      {icon}
      <Typography variant="body2" sx={{ flex: 1, color: sage.ink }}>
        {children}
      </Typography>
      <ButtonBase
        onClick={action.onClick}
        sx={{
          typography: 'body2',
          fontWeight: 500,
          color: sage.creamText,
          borderRadius: 1,
        }}
      >
        {action.label}
      </ButtonBase>
    </Stack>
  );
}

/** Find a task you already have and put it on this goal. */
function AttachTaskDialog({
  goal,
  tasks,
  onClose,
  onAttach,
}: {
  goal: GoalRow;
  tasks: Task[];
  onClose: () => void;
  onAttach: (t: Task) => void;
}) {
  const options = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.goalId !== goal.id &&
            !t.deletedAt &&
            t.status !== TaskStatus.Done,
        )
        .sort((a, b) => a.title.localeCompare(b.title)),
    [tasks, goal.id],
  );
  const [picked, setPicked] = useState<Task[]>([]);
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Attach tasks</DialogTitle>
      <DialogContent>
        <Autocomplete
          multiple
          autoHighlight
          options={options}
          value={picked}
          onChange={(_, v) => setPicked(v)}
          getOptionLabel={(t) => t.title}
          noOptionsText="No tasks match"
          renderInput={(params) => (
            <TextField
              {...params}
              autoFocus
              label="Search your tasks"
              sx={{ mt: 1 }}
            />
          )}
        />
        <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
          A task on another goal moves to this one. It keeps its own category.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!picked.length}
          onClick={() => {
            picked.forEach(onAttach);
            onClose();
          }}
        >
          Attach
        </Button>
      </DialogActions>
    </Dialog>
  );
}
