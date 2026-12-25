import {
  Box,
  ButtonBase,
  Divider,
  ListItemIcon,
  Menu,
  MenuItem,
} from '@mui/material';
import { PlantIcon } from '@phosphor-icons/react';
import {
  GoalCountPer,
  goalGroup,
  type TaskPatch,
  type TaskRow,
} from '@sage/shared';
import { useState } from 'react';
import { useGoalOf, useGoals } from '../lib/goals';
import { sage } from '../theme/tokens';

/** Which goal a task moves forward, or none. */
export function GoalField({
  task,
  update,
}: {
  task: TaskRow;
  update: (d: TaskPatch) => void;
}) {
  const goals = useGoals() ?? [];
  const current = useGoalOf(task);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  // Achieved goals stay pickable, after the ones still under way.
  const listed = [...goals].sort(
    (a, b) =>
      Number(goalGroup(a) === 'achieved') - Number(goalGroup(b) === 'achieved'),
  );
  const pick = (goalId: string | null) => {
    update({ goalId });
    setAnchor(null);
  };
  return (
    <>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-label={`Goal: ${current?.title ?? 'none'}. Change`}
        sx={{
          gap: 0.75,
          px: 1.5,
          py: 0.75,
          borderRadius: 1,
          typography: 'body2',
          maxWidth: '100%',
          ...(current
            ? { bgcolor: 'background.default', color: sage.primaryText }
            : { color: sage.primaryText }),
        }}
      >
        {current && <PlantIcon size={16} />}
        <Box
          component="span"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {current?.title ?? (goals.length ? 'Add to a goal' : 'No goals yet')}
        </Box>
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={!!anchor && goals.length > 0}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {listed.map((g) => (
          <MenuItem
            key={g.id}
            selected={g.id === current?.id}
            onClick={() => pick(g.id)}
          >
            <ListItemIcon>
              <PlantIcon size={18} />
            </ListItemIcon>
            {g.title}
          </MenuItem>
        ))}
        {current && <Divider />}
        {current && <MenuItem onClick={() => pick(null)}>No goal</MenuItem>}
      </Menu>
    </>
  );
}

const PERS = [
  { value: GoalCountPer.Week, label: 'Week' },
  { value: GoalCountPer.Month, label: 'Month' },
  { value: GoalCountPer.Year, label: 'Year' },
];

/** For a repeating task on a goal: count its check-offs per week, month or year. */
export function CountPerField({
  task,
  update,
}: {
  task: TaskRow;
  update: (d: TaskPatch) => void;
}) {
  const chosen = task.goalCountPer ?? GoalCountPer.Week;
  return (
    <Box
      role="group"
      aria-label="Count per"
      sx={{
        display: 'inline-flex',
        gap: 0.5,
        p: 0.5,
        borderRadius: 1,
        bgcolor: 'background.default',
      }}
    >
      {PERS.map(({ value, label }) => {
        const on = chosen === value;
        return (
          <ButtonBase
            key={value}
            aria-pressed={on}
            onClick={() => update({ goalCountPer: value })}
            sx={{
              px: 1.5,
              py: 0.5,
              borderRadius: 1,
              typography: 'body2',
              color: on ? 'text.primary' : 'text.secondary',
              bgcolor: on ? 'background.paper' : 'transparent',
              boxShadow: on ? '0 1px 3px rgba(31, 42, 31, 0.12)' : 'none',
              transition: 'background-color 200ms, color 200ms',
              '&:hover': { color: 'text.primary' },
            }}
          >
            {label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}
