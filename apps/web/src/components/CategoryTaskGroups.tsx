import {
  type CollisionDetection,
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Box, Card, Divider, Stack, Typography } from '@mui/material';
import { listView, type TaskRow as Task } from '@sage/shared';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { useNow } from '../lib/device';
import { tagIdsOf } from '../lib/tags';
import {
  byOwnOrder,
  categoryOrder,
  currentPlaces,
  placeInOrder,
} from '../lib/taskOrder';
import { useOpenTask, useStepCounts, useTaskActions } from '../lib/useTaskData';
import { SortableTaskRow, useTaskDragSensors } from './SortableTaskRow';
import { GroupHeading } from './TaskGroup';
import { TaskRow } from './TaskRow';

type GroupKey = 'today' | 'upcoming' | 'someday' | 'onHold';
const GROUPS: { key: GroupKey; title: string; showDate: boolean }[] = [
  { key: 'today', title: 'Today', showDate: true },
  { key: 'upcoming', title: 'Upcoming', showDate: true },
  { key: 'someday', title: 'Someday', showDate: false },
  { key: 'onHold', title: 'On Hold', showDate: false },
];

const groupOf = (d: unknown) => (d as { group?: GroupKey } | undefined)?.group;

/** A task only trades places with others in its own group. */
const sameGroup: CollisionDetection = (args) =>
  closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter(
      (c) => groupOf(c.data.current) === groupOf(args.active.data.current),
    ),
  });

/**
 * A category's tasks: Today, Upcoming, Someday, and On Hold at the
 * bottom. Each group follows the category's own order, the same one the
 * Categories list shows, and tasks drag into a new place in their group.
 */
export function CategoryTaskGroups({
  categoryId,
  tasks,
  today,
  flat,
  empty,
  spacing = 4,
  withTags,
}: {
  categoryId: string;
  /** Every task, from useTasks. */
  tasks: Task[];
  today: string;
  /** Inside a white panel: a quiet outline instead of a raised card. */
  flat?: boolean;
  empty: ReactNode;
  spacing?: number;
  /** Show only tasks that have every one of these tags. */
  withTags?: string[];
}) {
  const now = useNow();
  const actions = useTaskActions();
  const steps = useStepCounts();
  const { open } = useOpenTask();
  const sensors = useTaskDragSensors();
  const [moving, setMoving] = useState<{
    group: GroupKey;
    ids: string[];
  } | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const justDragged = useRef(false);

  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const view = useMemo(() => {
    const v = listView(
      tasks.filter(
        (t) =>
          t.categoryId === categoryId &&
          (withTags ?? []).every((id) => tagIdsOf(t).includes(id)),
      ),
      today,
      now,
    );
    for (const g of GROUPS) v[g.key].sort(byOwnOrder);
    return v;
  }, [tasks, categoryId, today, now, withTags]);

  const idsIn = (g: GroupKey) =>
    moving?.group === g ? moving.ids : view[g].map((t) => t.id);
  const groups = GROUPS.filter((g) => view[g.key].length);

  const onDragStart = ({ active: a }: DragStartEvent) => {
    justDragged.current = true;
    setActive(String(a.id));
  };
  const finish = () => {
    setActive(null);
    setTimeout(() => (justDragged.current = false), 0);
  };
  const onDragEnd = ({ active: a, over }: DragEndEvent) => {
    finish();
    const group = groupOf(a.data.current);
    if (!group || !over || a.id === over.id) return;
    const shown = idsIn(group);
    const ids = arrayMove(
      shown,
      shown.indexOf(String(a.id)),
      shown.indexOf(String(over.id)),
    );
    setMoving({ group, ids });
    const whole = placeInOrder(
      categoryOrder(tasks, categoryId),
      ids,
      String(a.id),
    );
    void actions
      .moveTasks(categoryId, whole, currentPlaces(byId, whole))
      .finally(() => setMoving(null));
  };

  const activeTask = active ? byId.get(active) : undefined;

  if (groups.length === 0) return <>{empty}</>;

  return (
    <Stack
      spacing={spacing}
      onClickCapture={(e) => {
        if (!justDragged.current) return;
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={sameGroup}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={finish}
      >
        {groups.map((g) => {
          const ids = idsIn(g.key);
          return (
            <Stack key={g.key} spacing={flat ? 1 : 1.5}>
              <GroupHeading title={g.title} count={ids.length} />
              <Card
                sx={
                  flat
                    ? {
                        boxShadow: 'none',
                        border: 1,
                        borderColor: 'background.default',
                      }
                    : undefined
                }
              >
                <SortableContext
                  items={ids}
                  strategy={verticalListSortingStrategy}
                >
                  {ids.map((id, i) => {
                    const t = byId.get(id);
                    if (!t) return null;
                    return (
                      <Box key={id}>
                        {i > 0 && <Divider sx={{ ml: 7 }} />}
                        <SortableTaskRow
                          task={t}
                          data={{ group: g.key }}
                          today={today}
                          steps={steps.get(id)}
                          showDate={g.showDate}
                          onToggle={() => void actions.complete(t)}
                          onOpen={() => open(id)}
                        />
                      </Box>
                    );
                  })}
                </SortableContext>
              </Card>
            </Stack>
          );
        })}
        <DragOverlay>
          {activeTask && (
            <Card
              sx={{
                boxShadow: '0 12px 32px rgba(31, 42, 31, 0.18)',
                cursor: 'grabbing',
              }}
            >
              <TaskRow
                task={activeTask}
                category={undefined}
                today={today}
                steps={steps.get(activeTask.id)}
                showCategory={false}
                onToggle={() => undefined}
                onOpen={() => undefined}
              />
            </Card>
          )}
        </DragOverlay>
      </DndContext>
    </Stack>
  );
}

/** Quiet text for a category with nothing in it. */
export function NothingHere({ children }: { children: ReactNode }) {
  return <Typography color="text.secondary">{children}</Typography>;
}
