import {
  type CollisionDetection,
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  pointerWithin,
  rectIntersection,
  TouchSensor,
  type UniqueIdentifier,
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
  Box,
  ButtonBase,
  Card,
  Collapse,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  ArchiveIcon,
  CaretRightIcon,
  DotsSixVerticalIcon,
  DotsThreeIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShapesIcon,
} from '@phosphor-icons/react';
import {
  type CategoryRow,
  isActive,
  isHeld,
  type TaskRow as Task,
} from '@sage/shared';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CategoryDialog,
  type CategoryDialogMode,
} from '../components/CategoryDialog';
import { CategoryIcon } from '../components/CategoryIcon';
import { TaskRow } from '../components/TaskRow';
import { categoryLook } from '../lib/categoryLook';
import { useCategorySummaries } from '../lib/categorySummary';
import { useNow } from '../lib/device';
import { useQuickAdd } from '../lib/quickAdd';
import {
  useCategories,
  useOpenTask,
  useStepCounts,
  useTaskActions,
  useTasks,
} from '../lib/useTaskData';
import { sage } from '../theme/tokens';

export function IconCircle({
  icon,
  size = 40,
}: {
  icon?: string;
  size?: number;
}) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        borderRadius: '50%',
        bgcolor: categoryLook.tint,
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}
    >
      <CategoryIcon name={icon} size={size * 0.5} color={categoryLook.text} />
    </Box>
  );
}

const rowSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-start',
  gap: 2,
  width: '100%',
  textAlign: 'left',
  px: 2.5,
  py: 1.5,
} as const;

function RowText({ name, summary }: { name: string; summary: string }) {
  return (
    <Stack spacing={0.25} sx={{ minWidth: 0, flex: 1 }}>
      <Typography>{name}</Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ textWrap: 'pretty' }}
      >
        {summary}
      </Typography>
    </Stack>
  );
}

/** Room for the caret, or the ⋯ and drag handle, so rows never change size. */
const TRAILING_WIDTH = 72;
const trailingButtonSx = { width: 32, height: 32, p: 0 } as const;

/** Which categories are open, kept on this device between visits. */
const OPEN_KEY = 'sage.categories.open';
function useOpenCategories() {
  const [open, setOpen] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(OPEN_KEY) ?? '[]'));
    } catch {
      return new Set();
    }
  });
  useEffect(() => {
    localStorage.setItem(OPEN_KEY, JSON.stringify([...open]));
  }, [open]);
  const toggle = (id: string, to?: boolean) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (to ?? !next.has(id)) next.add(id);
      else next.delete(id);
      return next;
    });
  return { open, toggle };
}

/** Open tasks in the order they were put in. */
const byOwnOrder = (a: Task, b: Task) =>
  a.sortOrder - b.sortOrder || a.createdAt.localeCompare(b.createdAt);

type DragData = { type: 'category' } | { type: 'task'; categoryId: string };

const dataOf = (d: unknown) => d as DragData | undefined;

/**
 * Tasks land on the task under the finger, or on a category when it's
 * closed or empty. Categories only ever trade places with each other.
 */
const collide: CollisionDetection = (args) => {
  const kind = dataOf(args.active.data.current)?.type;
  const tiles = args.droppableContainers.filter(
    (c) => dataOf(c.data.current)?.type === 'category',
  );
  if (kind === 'category')
    return closestCenter({ ...args, droppableContainers: tiles });
  const hit =
    pointerWithin({ ...args, droppableContainers: tiles })[0] ??
    rectIntersection({ ...args, droppableContainers: tiles })[0];
  if (!hit) return [];
  const inside = args.droppableContainers.filter((c) => {
    const d = dataOf(c.data.current);
    return d?.type === 'task' && d.categoryId === hit.id;
  });
  if (inside.length) {
    const near = closestCenter({ ...args, droppableContainers: inside });
    if (near.length) return near;
  }
  return [hit];
};

/** A task in an open category: press and hold (or drag with a mouse) to move it. */
function SortableTask({
  task,
  categoryId,
  today,
  steps,
  onToggle,
  onOpen,
}: {
  task: Task;
  categoryId: string;
  today: string;
  steps?: { done: number; total: number };
  onToggle: () => void;
  onOpen: () => void;
}) {
  const { listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: task.id,
      data: { type: 'task', categoryId } satisfies DragData,
    });
  // The keyboard sensor stays with the category handles, so Enter and
  // Space still open and tick tasks.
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
        category={undefined}
        today={today}
        steps={steps}
        showDate
        showCategory={false}
        onToggle={onToggle}
        onOpen={onOpen}
      />
    </Box>
  );
}

/**
 * One category: its row, and under it, when open, its tasks. The row is
 * the same in both modes so nothing moves when Edit is turned on; editing
 * closes every category and swaps the caret for options and a handle.
 */
function CategoryTile({
  category,
  summary,
  editing,
  expanded,
  selected,
  dropTarget,
  children,
  onToggle,
  onMore,
}: {
  category: CategoryRow;
  summary: string;
  editing: boolean;
  expanded: boolean;
  selected: boolean;
  /** A task is being dragged over this closed category. */
  dropTarget: boolean;
  children: ReactNode;
  onToggle: () => void;
  onMore: (anchor: HTMLElement) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: category.id,
    data: { type: 'category' } satisfies DragData,
    // Always a place to drop tasks; only draggable while editing.
    disabled: { draggable: !editing, droppable: false },
  });
  const contentId = `category-${category.id}-tasks`;
  return (
    <Box
      ref={setNodeRef}
      sx={{
        position: 'relative',
        bgcolor: isDragging ? 'background.paper' : undefined,
        zIndex: isDragging ? 1 : 'auto',
        boxShadow: isDragging ? '0 8px 24px rgba(31, 42, 31, 0.12)' : 'none',
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <Box
        sx={{
          ...rowSx,
          position: 'relative',
          transition: 'background-color 200ms',
          bgcolor: dropTarget
            ? 'rgba(231, 239, 226, 0.9)'
            : selected
              ? 'rgba(231, 239, 226, 0.6)'
              : 'transparent',
          ...(!editing && {
            cursor: 'pointer',
            '@media (hover: hover)': {
              '&:hover': { bgcolor: 'rgba(231, 239, 226, 0.4)' },
              '&:hover .caret': { color: 'text.secondary' },
            },
          }),
        }}
      >
        <ButtonBase
          onClick={onToggle}
          disabled={editing}
          aria-expanded={editing ? undefined : expanded}
          aria-controls={editing ? undefined : contentId}
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            gap: 2,
            flex: 1,
            minWidth: 0,
            textAlign: 'left',
            // The whole row is the target; the trailing buttons sit above it.
            '&::after': editing
              ? undefined
              : { content: '""', position: 'absolute', inset: 0 },
          }}
        >
          <IconCircle icon={category.icon} />
          <RowText name={category.name} summary={summary} />
        </ButtonBase>
        <Stack
          direction="row"
          spacing={0.5}
          sx={{
            width: TRAILING_WIDTH,
            height: 32,
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'flex-end',
            position: 'relative',
          }}
        >
          {editing ? (
            <>
              <IconButton
                aria-label={`More options for ${category.name}`}
                onClick={(e) => onMore(e.currentTarget)}
                sx={{ ...trailingButtonSx, color: 'text.secondary' }}
              >
                <DotsThreeIcon size={20} weight="bold" />
              </IconButton>
              <IconButton
                ref={setActivatorNodeRef}
                aria-label={`Reorder ${category.name}`}
                {...attributes}
                {...listeners}
                sx={{
                  ...trailingButtonSx,
                  color: 'rgba(91, 102, 91, 0.5)',
                  cursor: isDragging ? 'grabbing' : 'grab',
                  touchAction: 'none',
                }}
              >
                <DotsSixVerticalIcon size={20} weight="light" />
              </IconButton>
            </>
          ) : (
            <Box
              className="caret"
              sx={{
                ...trailingButtonSx,
                color: 'rgba(91, 102, 91, 0.5)',
                display: 'grid',
                placeItems: 'center',
                transition: 'transform 200ms',
                transform: expanded ? 'rotate(90deg)' : 'none',
              }}
            >
              <CaretRightIcon size={18} weight="light" />
            </Box>
          )}
        </Stack>
      </Box>
      <Collapse in={expanded && !editing} unmountOnExit>
        <Box id={contentId} role="region" aria-label={`${category.name} tasks`}>
          {children}
        </Box>
      </Collapse>
    </Box>
  );
}

/** Under an open category's tasks: add one, or see the whole category. */
function TileFooter({
  name,
  held,
  onAdd,
  onSeeAll,
}: {
  name: string;
  held: number;
  onAdd: () => void;
  onSeeAll: () => void;
}) {
  const linkSx = {
    typography: 'body2',
    color: sage.primaryText,
    px: 1,
    py: 0.75,
    borderRadius: 1,
    '@media (hover: hover)': { '&:hover': { bgcolor: 'action.hover' } },
  } as const;
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        justifyContent: 'space-between',
        px: 1.5,
        py: 0.5,
      }}
    >
      <ButtonBase onClick={onAdd} sx={{ ...linkSx, gap: 0.75 }}>
        <PlusIcon size={16} />
        Add a task
      </ButtonBase>
      <ButtonBase onClick={onSeeAll} sx={linkSx} aria-label={`Open ${name}`}>
        {held > 0 ? `${held} on hold · See all` : 'See all'}
      </ButtonBase>
    </Stack>
  );
}

function ListCard({ children }: { children: ReactNode }) {
  return (
    <Card
      sx={{
        borderRadius: '20px',
        overflow: 'hidden',
        '& > * + *': { borderTop: 1, borderColor: 'background.default' },
      }}
    >
      {children}
    </Card>
  );
}

/**
 * All categories in one list, each opening in place to show its tasks.
 * Tasks drag to a new place, or onto another category to move there.
 * Edit closes them all and shows drag handles to reorder the categories,
 * and each one's options: Rename, Change icon, Archive. "See all" opens
 * the whole category (with On Hold): in the panel on the right on a wide
 * screen, elsewhere on its own page.
 */
export function CategoriesScreen() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('lg'));
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const selected = params.get('category');
  const categories = useCategories();
  const tasks = useTasks();
  const now = useNow();
  const summaries = useCategorySummaries(categories);
  const steps = useStepCounts();
  const actions = useTaskActions();
  const today = actions.today();
  const quickAdd = useQuickAdd();
  const { open: openTask } = useOpenTask();
  const expandedSet = useOpenCategories();
  const [editing, setEditing] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  /** Each category's task ids while a task is dragged or being saved. */
  const [moving, setMoving] = useState<Record<string, string[]> | null>(null);
  const [dragging, setDragging] = useState<
    { type: 'task'; id: string } | { type: 'category'; id: string } | null
  >(null);
  const [overClosed, setOverClosed] = useState<string | null>(null);
  const justDragged = useRef(false);
  const [menu, setMenu] = useState<{
    category: CategoryRow;
    anchor: HTMLElement;
  } | null>(null);
  const [dialog, setDialog] = useState<{
    mode: CategoryDialogMode;
    category?: CategoryRow;
  } | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // Press and hold, so a swipe still scrolls the page.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // While dragging, the list follows the local order until it's saved.
  const list = useMemo(() => {
    const rows = categories ?? [];
    if (!order) return rows;
    const byId = new Map(rows.map((c) => [c.id, c]));
    return order.map((id) => byId.get(id)).filter((c): c is CategoryRow => !!c);
  }, [categories, order]);

  const taskById = useMemo(
    () => new Map((tasks ?? []).map((t) => [t.id, t])),
    [tasks],
  );

  /** Each category's open tasks, in their own order, and how many are held. */
  const byCategory = useMemo(() => {
    const open = new Map<string, Task[]>();
    const held = new Map<string, number>();
    for (const t of tasks ?? []) {
      if (isActive(t, now)) {
        const l = open.get(t.categoryId) ?? [];
        l.push(t);
        open.set(t.categoryId, l);
      } else if (!t.deletedAt && isHeld(t, now))
        held.set(t.categoryId, (held.get(t.categoryId) ?? 0) + 1);
    }
    const ids = new Map<string, string[]>();
    for (const [id, l] of open)
      ids.set(
        id,
        l.sort(byOwnOrder).map((t) => t.id),
      );
    return { ids, held };
  }, [tasks, now]);

  const idsIn = (categoryId: string) =>
    moving?.[categoryId] ?? byCategory.ids.get(categoryId) ?? [];

  const isOpen = (id: string) => !editing && expandedSet.open.has(id);

  // Holding a task over a closed category opens it, to drop in place.
  useEffect(() => {
    if (!overClosed) return;
    const t = setTimeout(() => expandedSet.toggle(overClosed, true), 650);
    return () => clearTimeout(t);
  }, [overClosed]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!categories || !tasks) return null;

  /** The category whose list holds this task right now. */
  const containerOf = (taskId: string, state: Record<string, string[]>) =>
    Object.keys(state).find((k) => state[k].includes(taskId));

  const snapshot = () =>
    Object.fromEntries(categories.map((c) => [c.id, [...idsIn(c.id)]]));

  const onDragStart = ({ active }: DragStartEvent) => {
    justDragged.current = true;
    const kind = dataOf(active.data.current)?.type;
    if (kind === 'task') {
      setDragging({ type: 'task', id: String(active.id) });
      setMoving(snapshot());
    } else setDragging({ type: 'category', id: String(active.id) });
  };

  const overCategory = (over: { id: UniqueIdentifier; data: unknown }) => {
    const d = dataOf((over.data as { current?: unknown }).current);
    return d?.type === 'task' ? d.categoryId : String(over.id);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    const kind = dataOf(active.data.current)?.type;
    if (kind !== 'task' || !over || !moving) return;
    const target = overCategory(over);
    if (!isOpen(target)) {
      setOverClosed(target);
      return;
    }
    setOverClosed(null);
    const from = containerOf(String(active.id), moving);
    if (!from || from === target) return;
    setMoving((prev) => {
      if (!prev) return prev;
      const source = prev[from].filter((id) => id !== active.id);
      const dest = [...prev[target]];
      const at = dest.indexOf(String(over.id));
      dest.splice(at < 0 ? dest.length : at, 0, String(active.id));
      return { ...prev, [from]: source, [target]: dest };
    });
  };

  const endDrag = () => {
    setDragging(null);
    setOverClosed(null);
    // Let the click that ends a mouse drag pass without opening anything.
    setTimeout(() => (justDragged.current = false), 0);
  };

  const onDragCancel = () => {
    setMoving(null);
    endDrag();
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const kind = dataOf(active.data.current)?.type;
    endDrag();
    if (kind === 'category') {
      if (!over || active.id === over.id) return;
      const ids = list.map((c) => c.id);
      const next = arrayMove(
        ids,
        ids.indexOf(String(active.id)),
        ids.indexOf(String(over.id)),
      );
      setOrder(next);
      void actions
        .reorderCategories(next, new Map(categories.map((c, i) => [c.id, i])))
        .then(() => setOrder(null));
      return;
    }
    if (!moving) return;
    const id = String(active.id);
    if (!over) return setMoving(null);
    let target = overCategory(over);
    let ids: string[];
    if (!isOpen(target)) {
      // Dropped on a closed category: to the end of its list.
      ids = [...(byCategory.ids.get(target) ?? []).filter((t) => t !== id), id];
    } else if (containerOf(id, moving) !== target) {
      // It opened under the finger and nothing moved yet: in it goes.
      const dest = moving[target].filter((t) => t !== id);
      const at = dest.indexOf(String(over.id));
      dest.splice(at < 0 ? dest.length : at, 0, id);
      ids = dest;
    } else {
      ids = moving[target];
      const from = ids.indexOf(id);
      const to = ids.indexOf(String(over.id));
      if (to >= 0 && from !== to) ids = arrayMove(ids, from, to);
    }
    const settled = Object.fromEntries(
      Object.entries(moving).map(([k, v]) => [
        k,
        k === target ? ids : v.filter((t) => t !== id),
      ]),
    );
    setMoving(settled);
    const current = new Map(
      ids.map((t) => {
        const row = taskById.get(t);
        return [
          t,
          {
            categoryId: row?.categoryId ?? '',
            sortOrder: row?.sortOrder ?? -1,
          },
        ];
      }),
    );
    void actions.moveTasks(target, ids, current).finally(() => setMoving(null));
  };

  const seeAll = (c: CategoryRow) => {
    if (desktop) {
      setParams((prev) => {
        const p = new URLSearchParams(prev);
        p.set('category', c.id);
        return p;
      });
    } else navigate(`/categories/${c.id}`);
  };

  const summaryText = (id: string) =>
    summaries.byCategory.get(id) ?? 'Nothing open';

  const activeTask =
    dragging?.type === 'task' ? taskById.get(dragging.id) : undefined;

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'baseline',
          justifyContent: 'space-between',
          pt: 0.5,
        }}
      >
        <Typography variant="h1" sx={{ textWrap: 'balance' }}>
          Categories
        </Typography>
        <ButtonBase
          onClick={() => setEditing((v) => !v)}
          sx={{
            typography: 'body2',
            color: sage.primaryText,
            px: 0.5,
            py: 0.5,
            borderRadius: 1,
            '&:hover': { bgcolor: 'rgba(255,255,255,0.6)' },
          }}
        >
          {editing ? 'Done' : 'Edit'}
        </ButtonBase>
      </Stack>

      <Card sx={{ borderRadius: '20px' }}>
        <ButtonBase
          onClick={() => setDialog({ mode: 'new' })}
          sx={{ ...rowSx, p: 2, borderRadius: '20px' }}
        >
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              bgcolor: categoryLook.tint,
              display: 'grid',
              placeItems: 'center',
              color: categoryLook.text,
            }}
          >
            <PlusIcon size={20} />
          </Box>
          <Typography>New category</Typography>
        </ButtonBase>
      </Card>

      <Stack
        component="section"
        aria-label={editing ? 'Edit categories' : 'Your categories'}
        spacing={1}
        onClickCapture={(e) => {
          if (!justDragged.current) return;
          e.stopPropagation();
          e.preventDefault();
        }}
      >
        {list.length > 0 && (
          <ListCard>
            <DndContext
              sensors={sensors}
              collisionDetection={collide}
              // Tiles grow and shrink as tasks move between them.
              measuring={{
                droppable: { strategy: MeasuringStrategy.Always },
              }}
              onDragStart={onDragStart}
              onDragOver={onDragOver}
              onDragEnd={onDragEnd}
              onDragCancel={onDragCancel}
            >
              <SortableContext
                items={list.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                {list.map((c) => {
                  const ids = idsIn(c.id);
                  return (
                    <CategoryTile
                      key={c.id}
                      category={c}
                      summary={summaryText(c.id)}
                      editing={editing}
                      expanded={isOpen(c.id)}
                      selected={desktop && !editing && selected === c.id}
                      dropTarget={overClosed === c.id}
                      onToggle={() => expandedSet.toggle(c.id)}
                      onMore={(anchor) => setMenu({ category: c, anchor })}
                    >
                      <Box
                        sx={{ borderTop: 1, borderColor: 'background.default' }}
                      >
                        <SortableContext
                          items={ids}
                          strategy={verticalListSortingStrategy}
                        >
                          {ids.length === 0 && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              sx={{ px: 2.5, pt: 1.5, pb: 0.5 }}
                            >
                              Nothing open. Drag a task here to move it.
                            </Typography>
                          )}
                          {ids.map((id, i) => {
                            const t = taskById.get(id);
                            if (!t) return null;
                            return (
                              <Box key={id}>
                                {i > 0 && <Divider sx={{ ml: 7 }} />}
                                <SortableTask
                                  task={t}
                                  categoryId={c.id}
                                  today={today}
                                  steps={steps.get(id)}
                                  onToggle={() => void actions.complete(t)}
                                  onOpen={() => openTask(id)}
                                />
                              </Box>
                            );
                          })}
                        </SortableContext>
                        <TileFooter
                          name={c.name}
                          held={byCategory.held.get(c.id) ?? 0}
                          onAdd={() =>
                            quickAdd({ categoryId: c.id, someday: true })
                          }
                          onSeeAll={() => seeAll(c)}
                        />
                      </Box>
                    </CategoryTile>
                  );
                })}
              </SortableContext>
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
                      showDate
                      showCategory={false}
                      onToggle={() => undefined}
                      onOpen={() => undefined}
                    />
                  </Card>
                )}
              </DragOverlay>
            </DndContext>
          </ListCard>
        )}
        {summaries.uncategorized > 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 0.5 }}>
            No category · {summaries.uncategorized}{' '}
            {summaries.uncategorized === 1 ? 'task' : 'tasks'}
          </Typography>
        )}
        {list.length === 0 && (
          <Typography color="text.secondary">
            No categories yet. Add one to start sorting your tasks.
          </Typography>
        )}
      </Stack>

      <Menu
        anchorEl={menu?.anchor}
        open={!!menu}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { 'aria-label': 'Category actions' } }}
      >
        <MenuItem
          onClick={() => {
            setDialog({ mode: 'rename', category: menu!.category });
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <PencilSimpleIcon size={18} weight="light" />
          </ListItemIcon>
          Rename
        </MenuItem>
        <MenuItem
          onClick={() => {
            setDialog({ mode: 'icon', category: menu!.category });
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ShapesIcon size={18} weight="light" />
          </ListItemIcon>
          Change icon
        </MenuItem>
        <MenuItem
          onClick={() => {
            void actions.removeCategory(menu!.category.id);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ArchiveIcon size={18} weight="light" />
          </ListItemIcon>
          Archive
        </MenuItem>
      </Menu>

      {dialog && (
        <CategoryDialog
          mode={dialog.mode}
          category={dialog.category}
          onClose={() => setDialog(null)}
          onSave={({ name, icon }) => {
            if (dialog.mode === 'new')
              void actions.addCategory(name, icon, categories.length);
            else if (dialog.category)
              void actions.updateCategory(
                dialog.category.id,
                dialog.mode === 'rename' ? { name } : { icon },
              );
          }}
        />
      )}
    </Stack>
  );
}
