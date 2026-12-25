import { Box, ButtonBase, Card, Stack, Typography } from '@mui/material';
import { PlusIcon } from '@phosphor-icons/react';
import { goalGroup, goalProgress, type GoalRow } from '@sage/shared';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AffirmationCard } from '../components/AffirmationCard';
import { GoalDialog } from '../components/GoalDialog';
import { GoalRing, progressWords } from '../components/GoalRing';
import { PageTitle } from '../components/PageTitle';
import { GroupHeading } from '../components/TaskGroup';
import { categoryLook } from '../lib/categoryLook';
import { useDevice, useNow } from '../lib/device';
import { dueLabel } from '../lib/dueLabel';
import { GOAL_GROUPS, useGoalCompletions, useGoals } from '../lib/goals';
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
 * working toward, then On Hold, then a quiet Achieved group.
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

      {GOAL_GROUPS.map(({ key, title }) => {
        const list = grouped.get(key);
        if (!list?.length) return null;
        const quiet = key === 'achieved';
        return (
          <Stack key={key} component="section" aria-label={title} spacing={1.5}>
            {/* Only worth a heading once there's more than one kind. */}
            {grouped.size > 1 && (
              <GroupHeading title={title} count={list.length} />
            )}
            {list.map((g) => {
              const p = goalProgress(
                g.id,
                tasks,
                completions,
                today,
                user.timezone,
                now,
              );
              return (
                <Card key={g.id} sx={{ ...cardSx, opacity: quiet ? 0.75 : 1 }}>
                  <ButtonBase
                    onClick={() => navigate(`/goals/${g.id}`)}
                    sx={{ ...rowSx, p: 2, borderRadius: '20px' }}
                  >
                    <GoalRing done={p.done} total={p.total} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}
                      >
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
                            {p.nextDue.title},{' '}
                            {dueLabel(p.nextDue.dueDate!, today)}
                          </>
                        )}
                      </Typography>
                    </Box>
                  </ButtonBase>
                </Card>
              );
            })}
          </Stack>
        );
      })}

      <Card sx={cardSx}>
        <ButtonBase
          onClick={() => setAdding(true)}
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
          <Typography>New goal</Typography>
        </ButtonBase>
      </Card>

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
