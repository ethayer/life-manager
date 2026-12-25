import {
  Box,
  Button,
  Card,
  CardContent,
  Collapse,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { CaretDownIcon, PlantIcon, PlusIcon } from '@phosphor-icons/react';
import {
  addDays,
  isActive,
  isHeld,
  orderMyDay,
  Priority,
  TodayGrouping,
  todayView,
  zonedInstant,
  type CategoryRow,
  type TaskRow as Task,
} from '@sage/shared';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { useDevice, useNow } from '../lib/device';
import { useQuickAdd } from '../lib/quickAdd';
import {
  useCategories,
  useCompletionsSince,
  useDayPlacements,
  useOpenTask,
  useTaskActions,
  useTasks,
} from '../lib/useTaskData';
import { useTodayGrouping } from '../lib/todayGrouping';
import { CategoryIcon } from './CategoryIcon';
import { AffirmationCard } from './AffirmationCard';
import { DayProgress } from './DayProgress';
import { useKindPick } from '../lib/kindWords';
import { MyDayList } from './MyDayList';
import { GroupHeading, TaskGroup } from './TaskGroup';
import { TaskRow } from './TaskRow';
import { TodayAddRow } from './TodayAddRow';
import { TodayGroupingSwitch } from './TodayGroupingSwitch';

const PRIORITY_GROUPS = [
  { priority: Priority.High, title: 'High Priority' },
  { priority: Priority.Medium, title: 'Medium Priority' },
  { priority: Priority.Low, title: 'Low Priority' },
];

/** Today's tasks as plain groups: a heading, then the usual rows. */
function GroupedDay({
  tasks,
  grouping,
  categories,
  categoryOrder,
  today,
}: {
  tasks: Task[];
  grouping: TodayGrouping;
  categories: Map<string, CategoryRow>;
  categoryOrder: CategoryRow[];
  today: string;
}) {
  const groups =
    grouping === TodayGrouping.Priority
      ? PRIORITY_GROUPS.map((g) => ({
          key: g.priority,
          title: g.title,
          icon: undefined as string | undefined,
          tasks: tasks.filter((t) => t.priority === g.priority),
        }))
      : [
          ...categoryOrder.map((c) => ({
            key: c.id,
            title: c.name,
            icon: c.icon as string | undefined,
            tasks: tasks.filter((t) => t.categoryId === c.id),
          })),
          {
            // Never lose a task whose category isn't shown.
            key: 'other',
            title: 'Other',
            icon: undefined,
            tasks: tasks.filter(
              (t) => !categoryOrder.some((c) => c.id === t.categoryId),
            ),
          },
        ];
  return (
    <Stack spacing={3}>
      {groups
        .filter((g) => g.tasks.length > 0)
        .map((g) => (
          <Stack key={g.key} spacing={1.5}>
            <GroupHeading
              title={g.title}
              count={g.tasks.length}
              icon={g.icon && <CategoryIcon name={g.icon} size={20} />}
            />
            <TaskGroup
              tasks={g.tasks}
              categories={categories}
              today={today}
              withSteps
            />
          </Stack>
        ))}
    </Stack>
  );
}

function EmptyDay({ onAdd }: { onAdd: () => void }) {
  return (
    <Card>
      <CardContent sx={{ py: 6, textAlign: 'center' }}>
        <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              bgcolor: 'background.default',
              color: 'primary.main',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <PlantIcon size={28} weight="duotone" />
          </Box>
          <Typography variant="subtitle1">Nothing planned yet</Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 360 }}>
            That’s a peaceful start. Add one small thing when you’re ready.
          </Typography>
          <Button
            variant="contained"
            startIcon={<PlusIcon size={20} weight="light" />}
            sx={{ mt: 1 }}
            onClick={onAdd}
          >
            Add a task
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

/** Still waiting, your day, and what's already done. */
export function TodayLists({
  onAllDone,
}: {
  /** Told when every task today is done, so the page can say so. */
  onAllDone?: (allDone: boolean) => void;
} = {}) {
  const { user } = useDevice();
  const now = useNow();
  const actions = useTaskActions();
  const quickAdd = useQuickAdd();
  const { open } = useOpenTask();
  const tasks = useTasks();
  const categoryRows = useCategories();
  const today = actions.today();
  const startOfDay = useMemo(
    () => zonedInstant(today, '00:00', user.timezone).toISOString(),
    [today, user.timezone],
  );
  const completions = useCompletionsSince(startOfDay);
  const [showDone, setShowDone] = useState(false);
  const [grouping, setGrouping] = useTodayGrouping();

  const categoryOrder = useMemo(
    () =>
      (categoryRows ?? [])
        .filter((c) => !c.deletedAt)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [categoryRows],
  );
  const categories = useMemo(
    () => new Map((categoryRows ?? []).map((c) => [c.id, c])),
    [categoryRows],
  );
  const byId = useMemo(
    () => new Map((tasks ?? []).map((t) => [t.id, t])),
    [tasks],
  );
  const placements = useDayPlacements();
  const view = useMemo(
    () => todayView(tasks ?? [], today, now),
    [tasks, today, now],
  );
  // Overdue tasks sit in the day with everything else, in your own order;
  // every grouping follows that order inside its groups.
  const myDay = useMemo(
    () =>
      orderMyDay(
        [...view.stillWaiting, ...view.today],
        placements ?? [],
        today,
      ),
    [view.stillWaiting, view.today, placements, today],
  );
  // A look ahead: what's due tomorrow, and holds that end by then, in the
  // order My day expects to put them.
  const tomorrow = addDays(today, 1);
  const [showTomorrow, setShowTomorrow] = useState(false);
  const tomorrowTasks = useMemo(() => {
    const dayAfter = zonedInstant(addDays(today, 2), '00:00', user.timezone);
    const list = (tasks ?? []).filter((t) =>
      isHeld(t, now)
        ? !!t.holdUntil && new Date(t.holdUntil) < dayAfter && !t.deletedAt
        : isActive(t, now) && t.dueDate === tomorrow,
    );
    return orderMyDay(list, placements ?? [], tomorrow);
  }, [tasks, now, today, tomorrow, placements, user.timezone]);
  const middleWords = useKindPick('todayMiddle');
  // Past midnight the last query's check-offs linger for a moment; leave
  // yesterday's out so the new day never starts by counting them down.
  const finished = (completions ?? []).filter(
    (c) => c.completedAt >= startOfDay && byId.has(c.taskId),
  );
  const loaded = !!tasks && !!categoryRows && !!placements;
  const allDone = loaded && finished.length > 0 && myDay.length === 0;
  useEffect(() => onAllDone?.(allDone), [allDone, onAllDone]);
  const highLeft = myDay.filter((t) => t.priority === Priority.High).length;
  const restLeft = myDay.length - highLeft;

  if (!tasks || !categoryRows || !placements) return null;

  return (
    <Stack spacing={4}>
      {finished.length + myDay.length > 0 && (
        // Keyed by day: a new day starts fresh instead of gliding back to 0.
        <DayProgress
          key={today}
          done={finished.length}
          high={highLeft}
          rest={restLeft}
        />
      )}

      <Stack spacing={2}>
        <TodayGroupingSwitch value={grouping} onChange={setGrouping} />
        {myDay.length > 0 ? (
          <>
            {grouping === TodayGrouping.MyDay ? (
              <MyDayList tasks={myDay} categories={categories} today={today} />
            ) : (
              <GroupedDay
                tasks={myDay}
                grouping={grouping}
                categories={categories}
                categoryOrder={categoryOrder}
                today={today}
              />
            )}
            <TodayAddRow today={today} />
          </>
        ) : finished.length > 0 ? (
          // The card at the top says it's all done; here, just room for more.
          <TodayAddRow today={today} />
        ) : (
          <EmptyDay onAdd={() => quickAdd()} />
        )}
      </Stack>

      {/* Many places: a second card under the add row, in the next colour. */}
      {middleWords && (myDay.length > 0 || finished.length > 0) && (
        <AffirmationCard n={1} iconName={middleWords.icon}>
          {middleWords.text}
        </AffirmationCard>
      )}

      {/* What's done and what's next sit together, as two quiet lines. */}
      <Stack spacing={0.5}>
        {finished.length > 0 && (
          <Box>
            <Button
              onClick={() => setShowDone((v) => !v)}
              aria-expanded={showDone}
              endIcon={
                <CaretDownIcon
                  size={16}
                  style={{
                    transform: showDone ? 'rotate(180deg)' : undefined,
                    transition: 'transform 150ms',
                  }}
                />
              }
              sx={{ alignSelf: 'flex-start', color: 'text.secondary', ml: -1 }}
            >
              Completed Today · {finished.length}
            </Button>
            <Collapse in={showDone}>
              <Card
                sx={{
                  mt: 1,
                  mb: 2,
                  bgcolor: 'transparent',
                  boxShadow: 'none',
                  border: 1,
                  borderColor: 'divider',
                }}
              >
                {finished.map((c, i) => {
                  const t = byId.get(c.taskId)!;
                  return (
                    <Fragment key={c.id}>
                      {i > 0 && <Divider sx={{ ml: 7 }} />}
                      <TaskRow
                        task={t}
                        category={categories.get(t.categoryId)}
                        today={today}
                        done
                        onToggle={() => void actions.undo(c)}
                        onOpen={() => open(t.id)}
                      />
                    </Fragment>
                  );
                })}
              </Card>
            </Collapse>
          </Box>
        )}

        <Box>
          <Button
            onClick={() => setShowTomorrow((v) => !v)}
            disabled={tomorrowTasks.length === 0}
            aria-expanded={showTomorrow}
            endIcon={
              tomorrowTasks.length > 0 && (
                <CaretDownIcon
                  size={16}
                  style={{
                    transform: showTomorrow ? 'rotate(180deg)' : undefined,
                    transition: 'transform 150ms',
                  }}
                />
              )
            }
            sx={{
              alignSelf: 'flex-start',
              color: 'text.secondary',
              ml: -1,
              '&.Mui-disabled': { color: 'text.secondary' },
            }}
          >
            Planned For Tomorrow · {tomorrowTasks.length}
          </Button>
          <Collapse in={showTomorrow && tomorrowTasks.length > 0} unmountOnExit>
            <Box sx={{ mt: 1 }}>
              <TaskGroup
                tasks={tomorrowTasks}
                categories={categories}
                today={today}
                showDate={false}
                flat
              />
            </Box>
          </Collapse>
        </Box>
      </Stack>
    </Stack>
  );
}
