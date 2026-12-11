import {
  type CollisionDetection,
  closestCenter,
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  MeasuringStrategy,
  pointerWithin,
  rectIntersection,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Box,
  Button,
  ButtonBase,
  Card,
  Collapse,
  Divider,
  IconButton,
  InputBase,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import {
  ArchiveIcon,
  ArrowSquareOutIcon,
  CaretDownIcon,
  DotsSixVerticalIcon,
  DotsThreeIcon,
  PencilSimpleIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import {
  ARCHIVE_DAYS,
  type CategoryRow,
  isActive,
  type TaskRow as Task,
} from '@sage/shared';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CategoryDialog } from '../components/CategoryDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  SortableTaskRow,
  useTaskDragSensors,
} from '../components/SortableTaskRow';
import { useTaskMatchPicker } from '../components/TaskMatches';
import { TaskRow } from '../components/TaskRow';
import { categoryLook } from '../lib/categoryLook';
import { useOpenCategories } from '../lib/closedCategories';
import { useCategorySummaries } from '../lib/categorySummary';
import { useNow } from '../lib/device';
import {
  byOwnOrder,
  categoryOrder,
  currentPlaces,
  placeInOrder,
} from '../lib/taskOrder';
import {
  useCategories,
  useOpenTask,
  useStepCounts,
  useTaskActions,
  useTasks,
} from '../lib/useTaskData';
import { sage } from '../theme/tokens';
import { PageTitle } from '../components/PageTitle';
import { AffirmationCard } from '../components/AffirmationCard';
import { useKindPick } from '../lib/kindWords';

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

/**
 * The name with what's due today, and the description, both shown
 * before the category is opened.
 */
function CategoryHeading({
  name,
  dueToday,
  description,
}: {
  name: string;
  dueToday: number;
  description: string | null;
}) {
  return (
    <Stack spacing={0.25} sx={{ minWidth: 0, flex: 1 }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'baseline', columnGap: 1, flexWrap: 'wrap' }}
      >
        <Typography variant="h3" component="h2">
          {name}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {dueToday ? `${dueToday} due today` : 'You’re all caught up!'}
        </Typography>
      </Stack>
      {description && (
        <Typography
          component="span"
          variant="body2"
          color="text.secondary"
          sx={{
            display: '-webkit-box',
            WebkitBoxOrient: 'vertical',
            WebkitLineClamp: 3,
            overflow: 'hidden',
            pt: 0.5,
            textWrap: 'pretty',
            '& p': { m: 0 },
          }}
          // Sanitized by the editor and again by the server.
          dangerouslySetInnerHTML={{ __html: description }}
        />
      )}
    </Stack>
  );
}

const trailingButtonSx = {
  width: 32,
  height: 32,
  p: 0,
  borderRadius: 2,
  color: 'text.secondary',
} as const;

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

/**
 * One category, as its own card: its heading, and under it, when open,
 * its description, tasks and a field to add one. The heading is the same
 * in both modes so nothing moves when Edit is turned on; editing closes
 * every category and swaps the caret for a handle to drag it into place.
 */
function CategoryTile({
  category,
  dueToday,
  editing,
  expanded,
  dropTarget,
  children,
  onToggle,
  onMore,
}: {
  category: CategoryRow;
  dueToday: number;
  editing: boolean;
  expanded: boolean;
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
  const label = editing
    ? undefined
    : `${expanded ? 'Close' : 'Open'} ${category.name}`;
  return (
    <Card
      ref={setNodeRef}
      component="article"
      sx={{
        position: 'relative',
        zIndex: isDragging ? 1 : 'auto',
        ...(isDragging && { boxShadow: '0 12px 32px rgba(31, 42, 31, 0.16)' }),
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          p: 2,
          position: 'relative',
          transition: 'background-color 200ms',
          bgcolor: dropTarget ? 'rgba(231, 239, 226, 0.9)' : 'transparent',
          ...(!editing && {
            cursor: 'pointer',
            '@media (hover: hover)': {
              '&:hover': { bgcolor: 'rgba(231, 239, 226, 0.35)' },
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
            // Static, so the hit area and the ripple fill the whole heading,
            // as on task rows. The ⋯, caret and handle sit above it.
            position: 'static',
            '&::before': editing
              ? undefined
              : { content: '""', position: 'absolute', inset: 0 },
            '& .MuiTouchRipple-root': { color: 'primary.main' },
            '& .MuiTouchRipple-rippleVisible': { opacity: 0.12 },
            '& .MuiTouchRipple-ripplePulsate': { opacity: 0.08 },
          }}
        >
          <IconCircle icon={category.icon} />
          <CategoryHeading
            name={category.name}
            dueToday={dueToday}
            description={category.description}
          />
        </ButtonBase>
        <Stack
          direction="row"
          spacing={0.5}
          sx={{ flexShrink: 0, alignItems: 'center', position: 'relative' }}
        >
          <IconButton
            aria-label={`More options for ${category.name}`}
            aria-haspopup="menu"
            onClick={(e) => onMore(e.currentTarget)}
            sx={trailingButtonSx}
          >
            <DotsThreeIcon size={20} weight="bold" />
          </IconButton>
          {editing ? (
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
          ) : (
            <IconButton
              aria-label={label}
              aria-expanded={expanded}
              aria-controls={contentId}
              onClick={onToggle}
              sx={trailingButtonSx}
            >
              <CaretDownIcon
                size={18}
                weight="light"
                style={{
                  transition: 'transform 200ms',
                  transform: expanded ? 'rotate(180deg)' : 'none',
                }}
              />
            </IconButton>
          )}
        </Stack>
      </Box>
      <Collapse in={expanded && !editing} unmountOnExit>
        <Box
          id={contentId}
          role="region"
          aria-label={`${category.name} tasks`}
          // A straight rule between the heading and the tasks.
          sx={{
            borderTop: 1,
            borderColor: 'background.default',
            borderRadius: 0,
          }}
        >
          {children}
        </Box>
      </Collapse>
    </Card>
  );
}

/**
 * Under an open category's tasks: type a title and add it at the end.
 * Tasks you already have that look like it show up below, from any
 * category, so you can bring one back instead of making a copy.
 */
function AddTaskField({
  name,
  onAdd,
}: {
  name: string;
  onAdd: (title: string) => void;
}) {
  const [title, setTitle] = useState('');
  const matches = useTaskMatchPicker({
    title,
    forDate: null,
    onAddNew: () => {
      onAdd(title.trim());
      setTitle('');
    },
    onReused: () => setTitle(''),
  });
  return (
    <Stack spacing={1} sx={{ mx: 2, mt: 1, mb: 2 }}>
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          matches.submit();
        }}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          pl: 1.5,
          pr: 0.5,
          py: 0.25,
          borderRadius: 2,
          bgcolor: 'rgba(231, 239, 226, 0.6)',
          transition: 'box-shadow 200ms',
          '&:focus-within': (t) => ({
            boxShadow: `0 0 0 2px ${t.palette.primary.main}`,
          }),
        }}
      >
        <PlusIcon size={18} color={sage.primaryText} aria-hidden />
        <InputBase
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={matches.onKeyDown}
          placeholder={`Add a task to ${name}…`}
          inputProps={{ 'aria-label': `Add a task to ${name}`, maxLength: 300 }}
          sx={{ flex: 1, py: 0.75 }}
        />
        <Button type="submit" size="small" disabled={!title.trim()}>
          Add
        </Button>
      </Box>
      {matches.list}
    </Stack>
  );
}

/**
 * All categories in one list, each opening in place to show its tasks.
 * Tasks drag to a new place, or onto another category to move there.
 * Edit closes them all and shows drag handles to reorder the categories,
 * and each one's options: Edit (the same editor as New) and Archive.
 * Categories start open; the ones you close stay closed on every device.
 * Each is its own card; its ⋯ menu opens the category's own page (with
 * On Hold) or its editor.
 */
export function CategoriesScreen() {
  const navigate = useNavigate();
  const kindWords = useKindPick('indexPage', { seed: 'index:Categories' });
  const categories = useCategories();
  const tasks = useTasks();
  const now = useNow();
  const summaries = useCategorySummaries(categories);
  const steps = useStepCounts();
  const actions = useTaskActions();
  const today = actions.today();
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
  /** The category editor: empty for a new one. */
  const [dialog, setDialog] = useState<{ category?: CategoryRow } | null>(null);
  const [archiving, setArchiving] = useState<CategoryRow | null>(null);

  const sensors = useTaskDragSensors();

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

  /** Each category's open tasks, in their own order. */
  const byCategory = useMemo(() => {
    const open = new Map<string, Task[]>();
    for (const t of tasks ?? []) {
      if (isActive(t, now)) {
        const l = open.get(t.categoryId) ?? [];
        l.push(t);
        open.set(t.categoryId, l);
      }
    }
    const ids = new Map<string, string[]>();
    for (const [id, l] of open)
      ids.set(
        id,
        l.sort(byOwnOrder).map((t) => t.id),
      );
    return { ids };
  }, [tasks, now]);

  const idsIn = (categoryId: string) =>
    moving?.[categoryId] ?? byCategory.ids.get(categoryId) ?? [];

  const isOpen = (id: string) => !editing && expandedSet.isOpen(id);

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
    // Held tasks stay in the category's order too, out of sight here.
    const whole = placeInOrder(categoryOrder(tasks, target), ids, id);
    void actions
      .moveTasks(target, whole, currentPlaces(taskById, whole))
      .finally(() => setMoving(null));
  };

  /** A quick task at the end of the category, with no date. */
  const addTask = (categoryId: string, title: string) => {
    const order = categoryOrder(tasks, categoryId).map(
      (id) => taskById.get(id)?.sortOrder ?? 0,
    );
    void actions.addTask(
      categoryId,
      title,
      order.length ? Math.max(...order) + 1 : 0,
    );
  };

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
        <PageTitle sx={{ textWrap: 'balance' }}>Categories</PageTitle>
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
      {kindWords && (
        <AffirmationCard n={0} iconName={kindWords.icon}>
          {kindWords.text}
        </AffirmationCard>
      )}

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
          <Stack spacing={1.5}>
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
                      dueToday={summaries.byCategory.get(c.id)?.dueToday ?? 0}
                      editing={editing}
                      expanded={isOpen(c.id)}
                      dropTarget={overClosed === c.id}
                      onToggle={() => expandedSet.toggle(c.id)}
                      onMore={(anchor) => setMenu({ category: c, anchor })}
                    >
                      <>
                        <SortableContext
                          items={ids}
                          strategy={verticalListSortingStrategy}
                        >
                          {ids.length === 0 && (
                            // Room to drop a task into, with nothing to read.
                            <Box aria-hidden sx={{ height: 48 }} />
                          )}
                          {ids.map((id, i) => {
                            const t = taskById.get(id);
                            if (!t) return null;
                            return (
                              <Box key={id}>
                                {i > 0 && <Divider sx={{ ml: 7 }} />}
                                <SortableTaskRow
                                  task={t}
                                  data={{ type: 'task', categoryId: c.id }}
                                  today={today}
                                  steps={steps.get(id)}
                                  onToggle={() => void actions.complete(t)}
                                  onOpen={() => openTask(id)}
                                />
                              </Box>
                            );
                          })}
                        </SortableContext>
                        <AddTaskField
                          name={c.name}
                          onAdd={(title) => addTask(c.id, title)}
                        />
                      </>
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
          </Stack>
        )}
        {summaries.uncategorized > 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 0.5 }}>
            No category · {summaries.uncategorized}{' '}
            {summaries.uncategorized === 1 ? 'task' : 'tasks'}
          </Typography>
        )}
        {list.length === 0 && (
          <Typography color="text.secondary">
            No categories yet. Add one below to start sorting your tasks.
          </Typography>
        )}
      </Stack>

      {/* At the bottom, after the categories you have. */}
      <Card sx={{ borderRadius: '20px' }}>
        <ButtonBase
          onClick={() => setDialog({})}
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
            navigate(`/categories/${menu!.category.id}`);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ArrowSquareOutIcon size={18} weight="light" />
          </ListItemIcon>
          Open category
        </MenuItem>
        <MenuItem
          onClick={() => {
            setDialog({ category: menu!.category });
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <PencilSimpleIcon size={18} weight="light" />
          </ListItemIcon>
          Edit category
        </MenuItem>
        <MenuItem
          onClick={() => {
            setArchiving(menu!.category);
            setMenu(null);
          }}
        >
          <ListItemIcon>
            <ArchiveIcon size={18} weight="light" />
          </ListItemIcon>
          Archive
        </MenuItem>
      </Menu>

      <ConfirmDialog
        open={!!archiving}
        title="Archive this category?"
        confirm="Archive"
        onConfirm={() => archiving && void actions.removeCategory(archiving.id)}
        onClose={() => setArchiving(null)}
      >
        “{archiving?.name}” will rest in the Archive for {ARCHIVE_DAYS} days.
        Its tasks stay, without a category. You can restore it from Settings
        until then.
      </ConfirmDialog>

      {dialog && (
        <CategoryDialog
          category={dialog.category}
          onClose={() => setDialog(null)}
          onSave={(draft) => {
            if (dialog.category)
              void actions.updateCategory(dialog.category.id, draft);
            else void actions.addCategory(draft, categories.length);
          }}
        />
      )}
    </Stack>
  );
}
