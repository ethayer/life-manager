import {
  Box,
  Button,
  ButtonBase,
  Card,
  Collapse,
  Stack,
  Typography,
} from '@mui/material';
import { CaretDownIcon } from '@phosphor-icons/react';
import { goalGroup, goalProgress, type GoalRow } from '@sage/shared';
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AffirmationCard } from '../components/AffirmationCard';
import { GoalDialog } from '../components/GoalDialog';
import { GoalRing, progressWords } from '../components/GoalRing';
import { PageTitle } from '../components/PageTitle';
import { QuietAddButton } from '../components/QuietAddButton';
import { useTaskDragSensors } from '../components/SortableTaskRow';
import { useDevice, useNow } from '../lib/device';
import { dueLabel } from '../lib/dueLabel';
import { useGoalCompletions, useGoals } from '../lib/goals';
import { useKindPick } from '../lib/kindWords';
import { useTaskActions, useTasks } from '../lib/useTaskData';

const cardSx = { borderRadius: '20px' } as const;
const rowSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  width: '100%',
  textAlign: 'left',
  justifyContent: 'flex-start',
} as const;

/**
 * Every goal with its ring and the next thing due: the ones you're
 * working toward, with achieved and held goals folded away under quiet
 * Achieved and On Hold lines at the bottom.
 */
export function GoalsScreen() {
  const goals = useGoals();
  const tasks = useTasks();
  const completions = useGoalCompletions();
  const actions = useTaskActions();
  const { user } = useDevice();
  const now = useNow();
  const today = actions.today();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const kindWords = useKindPick('indexPage', { seed: 'index:Goals' });

  const grouped = useMemo(() => {
    const out = new Map<string, GoalRow[]>();
    for (const g of goals ?? []) {
      const key = goalGroup(g, now);
      out.set(key, [...(out.get(key) ?? []), g]);
    }
    return out;
  }, [goals, now]);

  if (!goals || !tasks || !completions) return null;

  const goalCard = (g: GoalRow, quiet = false) => {
    const p = goalProgress(g.id, tasks, completions, today, user.timezone, now);
    return (
      <Card key={g.id} sx={{ ...cardSx, opacity: quiet ? 0.75 : 1 }}>
        <ButtonBase
          onClick={() => navigate(`/goals/${g.id}`)}
          sx={{ ...rowSx, p: 2, borderRadius: '20px' }}
        >
          <GoalRing done={p.done} total={p.total} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
              {g.title}
            </Typography>
            {g.why && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {g.why}
              </Typography>
            )}
            <Typography variant="caption" color="text.secondary">
              {progressWords(p.done, p.total)}
              {!quiet && p.nextDue && (
                <>
                  {' · Next: '}
                  {p.nextDue.title}, {dueLabel(p.nextDue.dueDate!, today)}
                </>
              )}
            </Typography>
          </Box>
        </ButtonBase>
      </Card>
    );
  };
  const active = grouped.get('active') ?? [];
  const achieved = grouped.get('achieved') ?? [];
  const held = grouped.get('onHold') ?? [];

  return (
    <Stack spacing={3}>
      <PageTitle sx={{ pt: 0.5 }}>Goals</PageTitle>
      {kindWords && (
        <AffirmationCard n={0} iconName={kindWords.icon}>
          {kindWords.text}
        </AffirmationCard>
      )}

      {goals.length === 0 && (
        <Typography color="text.secondary">
          Nothing here yet. That’s a peaceful start. A goal gathers the tasks
          that move it forward.
        </Typography>
      )}

      {active.length > 0 && (
        <Stack component="section" aria-label="Working toward" spacing={1.5}>
          <GoalSortList goals={active} card={goalCard} />
        </Stack>
      )}

      <QuietAddButton onClick={() => setAdding(true)}>
        Add a goal…
      </QuietAddButton>

      {/* Achieved and resting goals stay out of the way, as quiet lines
          like Today's Completed Today and Planned For Tomorrow. */}
      {(achieved.length > 0 || held.length > 0) && (
        <Stack spacing={0.5}>
          <QuietFold label="Achieved" goals={achieved} card={goalCard} />
          <QuietFold label="On Hold" goals={held} card={goalCard} />
        </Stack>
      )}

      {adding && (
        <GoalDialog
          onClose={() => setAdding(false)}
          onSave={(draft) =>
            void actions
              .addGoal(draft, goals.length)
              .then((id) => navigate(`/goals/${id}`))
          }
        />
      )}
    </Stack>
  );
}

/** A closed-by-default line, "Achieved · 2", that opens to its goals. */
function QuietFold({
  label,
  goals,
  card,
}: {
  label: string;
  goals: GoalRow[];
  card: (g: GoalRow, quiet: boolean) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  if (!goals.length) return null;
  return (
    <Box component="section" aria-label={label}>
      <Button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        endIcon={
          <CaretDownIcon
            size={16}
            style={{
              transform: open ? 'rotate(180deg)' : undefined,
              transition: 'transform 150ms',
            }}
          />
        }
        sx={{ color: 'text.secondary', ml: -1 }}
      >
        {label} · {goals.length}
      </Button>
      <Collapse in={open}>
        <Stack spacing={1.5} sx={{ mt: 1, mb: 1.5 }}>
          {goals.map((g) => card(g, true))}
        </Stack>
      </Collapse>
    </Box>
  );
}

/**
 * The goals you're working toward, in your own order: drag one (press
 * and hold on a phone) to a new place, and every device keeps it.
 */
function GoalSortList({
  goals,
  card,
}: {
  goals: GoalRow[];
  card: (g: GoalRow) => ReactNode;
}) {
  const actions = useTaskActions();
  const sensors = useTaskDragSensors();
  const [moving, setMoving] = useState<string[] | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const justDragged = useRef(false);
  const byId = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals]);
  const ids = moving ?? goals.map((g) => g.id);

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
    void actions
      .reorderGoals(next, new Map(goals.map((g) => [g.id, g.sortOrder])))
      .finally(() => setMoving(null));
  };
  const dragged = active ? byId.get(active) : undefined;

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
        onDragStart={({ active: a }) => {
          justDragged.current = true;
          setActive(String(a.id));
        }}
        onDragEnd={onDragEnd}
        onDragCancel={finish}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <Stack spacing={1.5}>
            {ids.map((id) => {
              const g = byId.get(id);
              return g ? (
                <SortableGoal key={id} id={id}>
                  {card(g)}
                </SortableGoal>
              ) : null;
            })}
          </Stack>
        </SortableContext>
        <DragOverlay>
          {dragged && (
            <Box
              sx={{
                borderRadius: '20px',
                boxShadow: '0 12px 32px rgba(31, 42, 31, 0.18)',
                cursor: 'grabbing',
              }}
            >
              {card(dragged)}
            </Box>
          )}
        </DragOverlay>
      </DndContext>
    </Box>
  );
}

function SortableGoal({ id, children }: { id: string; children: ReactNode }) {
  const { listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });
  // The keyboard stays with the card's own button, so Enter still opens it.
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
      {children}
    </Box>
  );
}
