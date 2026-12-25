import {
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Box } from '@mui/material';
import type { ReactNode } from 'react';
import type { CategoryRow, TaskRow as Task } from '@sage/shared';
import { TaskRow } from './TaskRow';

/**
 * Drag sensors for task lists: a short drag with a mouse, and press and
 * hold on touch, so a swipe still scrolls the page.
 */
export function useTaskDragSensors() {
  return useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
}

/** A task row that drags into a new place in its list. */
export function SortableTaskRow({
  task,
  data,
  today,
  steps,
  showDate = true,
  category,
  showCategory = false,
  onToggle,
  onOpen,
  below,
  trailing,
  showGoal,
  done,
}: {
  task: Task;
  /** Shown under the title, such as the task's steps on Today. */
  below?: ReactNode;
  /** Shown beside the title where tasks from many categories mix. */
  category?: CategoryRow;
  showCategory?: boolean;
  /** What the list knows about this row while it's dragged. */
  data: Record<string, unknown>;
  today: string;
  steps?: { done: number; total: number };
  showDate?: boolean;
  onToggle: () => void;
  onOpen: () => void;
  /** A control at the row's end, such as a goal page's date. */
  trailing?: ReactNode;
  showGoal?: boolean;
  done?: boolean;
}) {
  const { listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id, data });
  // The keyboard stays with the row's own buttons, so Enter and Space
  // still open and tick tasks.
  const { onKeyDown: _k, ...pointerListeners } = listeners ?? {};
  return (
    <Box
      ref={setNodeRef}
      {...pointerListeners}
      sx={{
        opacity: isDragging ? 0.35 : 1,
        WebkitTouchCallout: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <TaskRow
        task={task}
        category={category}
        today={today}
        steps={steps}
        showDate={showDate}
        showCategory={showCategory}
        onToggle={onToggle}
        onOpen={onOpen}
        below={below}
        trailing={trailing}
        showGoal={showGoal}
        done={done}
      />
    </Box>
  );
}
