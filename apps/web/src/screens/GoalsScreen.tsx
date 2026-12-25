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
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AffirmationCard } from '../components/AffirmationCard';
import { GoalDialog } from '../components/GoalDialog';
import { GoalRing, progressWords } from '../components/GoalRing';
import { PageTitle } from '../components/PageTitle';
import { QuietAddButton } from '../components/QuietAddButton';
import { GroupHeading } from '../components/TaskGroup';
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
 * working toward, then a quiet Achieved group, and held goals folded
 * away under one quiet On Hold line at the bottom.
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
  const [showHeld, setShowHeld] = useState(false);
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
          {active.map((g) => goalCard(g))}
        </Stack>
      )}

      {achieved.length > 0 && (
        <Stack component="section" aria-label="Achieved" spacing={1.5}>
          {active.length > 0 && (
            <GroupHeading title="Achieved" count={achieved.length} />
          )}
          {achieved.map((g) => goalCard(g, true))}
        </Stack>
      )}

      <QuietAddButton onClick={() => setAdding(true)}>
        Add a goal…
      </QuietAddButton>

      {/* Resting goals stay out of the way, as one quiet line like Today's. */}
      {held.length > 0 && (
        <Box component="section" aria-label="On Hold">
          <Button
            onClick={() => setShowHeld((v) => !v)}
            aria-expanded={showHeld}
            endIcon={
              <CaretDownIcon
                size={16}
                style={{
                  transform: showHeld ? 'rotate(180deg)' : undefined,
                  transition: 'transform 150ms',
                }}
              />
            }
            sx={{ color: 'text.secondary', ml: -1 }}
          >
            On Hold · {held.length}
          </Button>
          <Collapse in={showHeld}>
            <Stack spacing={1.5} sx={{ mt: 1 }}>
              {held.map((g) => goalCard(g, true))}
            </Stack>
          </Collapse>
        </Box>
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
