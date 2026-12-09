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
import {
  CaretDownIcon,
  PlantIcon,
  PlusIcon,
  SparkleIcon,
} from '@phosphor-icons/react';
import {
  orderMyDay,
  Priority,
  TodayGrouping,
  todayView,
  zonedInstant,
  type CategoryRow,
  type TaskRow as Task,
} from '@sage/shared';
import { Fragment, useMemo, useState } from 'react';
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
import { DayProgress } from './DayProgress';
import { MyDayList } from './MyDayList';
import { GroupHeading, TaskGroup } from './TaskGroup';
import { TaskRow } from './TaskRow';
import { TodayGroupingSwitch } from './TodayGroupingSwitch';

const PRIORITY_GROUPS = [
  { priority: Priority.High, title: 'High priority' },
  { priority: Priority.Medium, title: 'Medium priority' },
  { priority: Priority.Low, title: 'Low priority' },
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
            <TaskGroup tasks={g.tasks} categories={categories} today={today} />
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
export function TodayLists() {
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
  const [showDone, setShowDone] = useState(true);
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
  // Every grouping follows My day order inside its groups.
  const myDay = useMemo(
    () => orderMyDay(view.today, placements ?? [], today),
    [view.today, placements, today],
  );
  const finished = (completions ?? []).filter((c) => byId.has(c.taskId));
  // The bar is about today only: Still waiting tasks don't count, so a
  // check-off of something overdue isn't counted as done either.
  const doneToday = finished.filter(
    (c) => !c.dueDateWas || c.dueDateWas >= today,
  ).length;
  const highLeft = view.today.filter((t) => t.priority === Priority.High).length;
  const restLeft = view.today.length - highLeft;

  if (!tasks || !categoryRows || !placements) return null;

  return (
    <Stack spacing={4}>
      {doneToday + view.today.length > 0 && (
        <DayProgress done={doneToday} high={highLeft} rest={restLeft} />
      )}

      {view.stillWaiting.length > 0 && (
        <Stack spacing={1.5}>
          <GroupHeading
            title="Still waiting"
            count={view.stillWaiting.length}
            hint="No rush. Finish it, move it to tomorrow, or set it aside."
          />
          <TaskGroup
            tasks={view.stillWaiting}
            categories={categories}
            today={today}
            showDate
            quickActions
          />
        </Stack>
      )}

      <Stack spacing={2}>
        <TodayGroupingSwitch value={grouping} onChange={setGrouping} />
        {view.today.length > 0 ? (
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
            <Button
              startIcon={<PlusIcon size={18} />}
              onClick={() => quickAdd()}
              sx={{ alignSelf: 'flex-start' }}
            >
              Add a task
            </Button>
          </>
        ) : finished.length > 0 ? (
          <Card sx={{ bgcolor: 'background.paper' }}>
            <CardContent
              sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}
            >
              <SparkleIcon size={24} weight="duotone" />
              <Typography>
                {view.stillWaiting.length
                  ? 'Nothing else planned for today.'
                  : 'That’s everything for today. Well done.'}
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <EmptyDay onAdd={() => quickAdd()} />
        )}
      </Stack>

      {finished.length > 0 && (
        <Stack spacing={1}>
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
            Completed · {finished.length}
          </Button>
          <Collapse in={showDone}>
            <Card
              sx={{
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
        </Stack>
      )}
    </Stack>
  );
}
