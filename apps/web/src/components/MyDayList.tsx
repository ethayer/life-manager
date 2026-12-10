import {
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
import { Box, Card, Divider } from '@mui/material';
import type { CategoryRow, TaskRow as Task } from '@sage/shared';
import { useMemo, useRef, useState } from 'react';
import { useOpenTask, useTaskActions } from '../lib/useTaskData';
import { SortableTaskRow, useTaskDragSensors } from './SortableTaskRow';
import { TaskRow } from './TaskRow';
import { TaskSteps } from './TaskSteps';

/**
 * My day: today's tasks in your own order. Drag one to a new place and
 * the whole list is saved for today, which also teaches the next days.
 */
export function MyDayList({
  tasks,
  categories,
  today,
}: {
  /** Today's tasks, already in My day order. */
  tasks: Task[];
  categories: Map<string, CategoryRow>;
  today: string;
}) {
  const actions = useTaskActions();
  const { open } = useOpenTask();
  const sensors = useTaskDragSensors();
  const [moving, setMoving] = useState<string[] | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const justDragged = useRef(false);

  const byId = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);
  const ids = moving ?? tasks.map((t) => t.id);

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
    if (!over || a.id === over.id) return;
    const next = arrayMove(
      ids,
      ids.indexOf(String(a.id)),
      ids.indexOf(String(over.id)),
    );
    setMoving(next);
    void actions.setDayOrder(today, next).finally(() => setMoving(null));
  };

  const activeTask = active ? byId.get(active) : undefined;

  return (
    <Box
      onClickCapture={(e) => {
        if (!justDragged.current) return;
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragCancel={finish}
      >
        <Card>
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            {ids.map((id, i) => {
              const t = byId.get(id);
              if (!t) return null;
              return (
                <Box key={id}>
                  {i > 0 && <Divider sx={{ ml: 7 }} />}
                  <SortableTaskRow
                    task={t}
                    data={{ list: 'myDay' }}
                    today={today}
                    below={<TaskSteps task={t} />}
                    category={categories.get(t.categoryId)}
                    showCategory
                    onToggle={() => void actions.complete(t)}
                    onOpen={() => open(id)}
                  />
                </Box>
              );
            })}
          </SortableContext>
        </Card>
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
                category={categories.get(activeTask.categoryId)}
                today={today}
                below={<TaskSteps task={activeTask} />}
                onToggle={() => undefined}
                onOpen={() => undefined}
              />
            </Card>
          )}
        </DragOverlay>
      </DndContext>
    </Box>
  );
}
