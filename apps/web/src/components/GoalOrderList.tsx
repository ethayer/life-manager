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
import type { TaskRow as Task } from '@sage/shared';
import { useMemo, useRef, useState } from 'react';
import { SortableTaskRow, useTaskDragSensors } from './SortableTaskRow';
import { TaskRow, type TaskRowProps } from './TaskRow';

type RowProps = Omit<TaskRowProps, 'task'>;

/**
 * A goal's tasks in its own order, as on My day: drag one to a new place
 * and the goal keeps that order on every device.
 */
export function GoalOrderList({
  tasks,
  rowProps,
  onReorder,
}: {
  /** Already in the goal's order. */
  tasks: Task[];
  rowProps: (t: Task) => RowProps;
  onReorder: (ids: string[]) => Promise<void>;
}) {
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
    void onReorder(next).finally(() => setMoving(null));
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
                    data={{ list: 'goal' }}
                    {...rowProps(t)}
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
              <TaskRow task={activeTask} {...rowProps(activeTask)} />
            </Card>
          )}
        </DragOverlay>
      </DndContext>
    </Box>
  );
}
