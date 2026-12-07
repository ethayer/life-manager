import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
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
import type { CategoryRow } from '@sage/shared';
import { type ReactNode, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CategoryDialog,
  type CategoryDialogMode,
} from '../components/CategoryDialog';
import { CategoryIcon } from '../components/CategoryIcon';
import { categoryLook } from '../lib/categoryLook';
import { useCategorySummaries } from '../lib/categorySummary';
import { useCategories, useTaskActions } from '../lib/useTaskData';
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
  px: 0.5,
  py: 1.5,
  borderRadius: 1,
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

/**
 * One category row, the same in both modes so nothing moves when Edit is
 * turned on: it opens the category normally, and while editing swaps the
 * caret for its options and a handle to drag it into place.
 */
function CategoryListRow({
  category,
  summary,
  editing,
  selected,
  onOpen,
  onMore,
}: {
  category: CategoryRow;
  summary: string;
  editing: boolean;
  selected: boolean;
  onOpen: () => void;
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
  } = useSortable({ id: category.id, disabled: !editing });
  return (
    <Box
      ref={setNodeRef}
      sx={{
        ...rowSx,
        my: 0.25,
        position: 'relative',
        bgcolor: isDragging
          ? 'background.paper'
          : selected
            ? 'rgba(231, 239, 226, 0.6)'
            : 'transparent',
        zIndex: isDragging ? 1 : 'auto',
        boxShadow: isDragging ? '0 8px 24px rgba(31, 42, 31, 0.12)' : 'none',
        ...(!editing && {
          cursor: 'pointer',
          '&:hover': { bgcolor: 'rgba(231, 239, 226, 0.4)' },
          '&:hover .caret': { color: 'text.secondary' },
        }),
      }}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <ButtonBase
        onClick={onOpen}
        disabled={editing}
        aria-current={selected ? 'true' : undefined}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-start',
          gap: 2,
          flex: 1,
          minWidth: 0,
          textAlign: 'left',
          borderRadius: 1,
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
            }}
          >
            <CaretRightIcon size={18} weight="light" />
          </Box>
        )}
      </Stack>
    </Box>
  );
}

function ListCard({ children }: { children: ReactNode }) {
  return (
    <Card
      sx={{
        borderRadius: '20px',
        px: 2,
        py: 1,
        '& > * + *': { borderTop: 1, borderColor: 'background.default' },
      }}
    >
      {children}
    </Card>
  );
}

/**
 * All categories in one list, with what's open and what's next. Edit
 * shows drag handles to reorder, and each row's options: Rename, Change
 * icon, Archive. On a wide screen the chosen category's tasks open in the
 * panel on the right; elsewhere it opens its own page.
 */
export function CategoriesScreen() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('lg'));
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const selected = params.get('category');
  const categories = useCategories();
  const summaries = useCategorySummaries(categories);
  const actions = useTaskActions();
  const [editing, setEditing] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const [menu, setMenu] = useState<{
    category: CategoryRow;
    anchor: HTMLElement;
  } | null>(null);
  const [dialog, setDialog] = useState<{
    mode: CategoryDialogMode;
    category?: CategoryRow;
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 6 },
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

  if (!categories) return null;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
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
  };

  const open = (c: CategoryRow) => {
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
      >
        {list.length > 0 && (
          <ListCard>
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
            >
              <SortableContext
                items={list.map((c) => c.id)}
                strategy={verticalListSortingStrategy}
              >
                {list.map((c) => (
                  <CategoryListRow
                    key={c.id}
                    category={c}
                    summary={summaryText(c.id)}
                    editing={editing}
                    selected={desktop && !editing && selected === c.id}
                    onOpen={() => open(c)}
                    onMore={(anchor) => setMenu({ category: c, anchor })}
                  />
                ))}
              </SortableContext>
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
