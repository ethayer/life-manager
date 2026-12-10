import { Box, Button, ButtonBase, Stack, Typography } from '@mui/material';
import type { IsoDate } from '@sage/shared';
import { type KeyboardEvent, type ReactNode, useState } from 'react';
import { categoryLook } from '../lib/categoryLook';
import { useDevice } from '../lib/device';
import {
  alreadyThere,
  type FoundMatch,
  repeatNote,
  useTaskMatches,
  whereItIs,
} from '../lib/taskMatches';
import { useTaskActions } from '../lib/useTaskData';
import { useBringBack } from './BringBackProvider';
import { CategoryIcon } from './CategoryIcon';

/**
 * Typing a new task: shows tasks you already have that look like it, so
 * you can bring one back instead of making a copy. Arrow keys move
 * through them and Enter picks one. Enter with none picked adds a new
 * task, except when one has exactly the same words: then it asks first.
 */
export function useTaskMatchPicker({
  title,
  forDate,
  onAddNew,
  onReused,
}: {
  title: string;
  /** Where a task brought back goes: due this day, or just reopened. */
  forDate: IsoDate | null;
  onAddNew: () => void;
  /** After bringing one back: clear the field, close the form… */
  onReused: () => void;
}): {
  /** Enter: add, pick, or ask about an exact match. */
  submit: () => void;
  onKeyDown: (e: KeyboardEvent) => void;
  list: ReactNode;
} {
  const matches = useTaskMatches(title);
  const bringBack = useBringBack();
  const [active, setActive] = useState(-1);
  const [confirm, setConfirm] = useState<FoundMatch | null>(null);
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);
  const [seen, setSeen] = useState(title);
  if (seen !== title) {
    setSeen(title);
    setActive(-1);
    setConfirm(null);
    setHiddenFor(null);
  }
  const shown = hiddenFor === title ? [] : matches;

  const pick = (m: FoundMatch) => {
    void bringBack(m.task, forDate);
    setConfirm(null);
    onReused();
  };
  const addNew = () => {
    setConfirm(null);
    onAddNew();
  };

  const submit = () => {
    if (!title.trim()) return;
    if (confirm) return pick(confirm);
    if (active >= 0 && shown[active]) return pick(shown[active]);
    const exact = matches.find((m) => m.exact);
    if (exact) {
      setHiddenFor(null);
      setConfirm(exact);
    } else addNew();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (confirm) {
      if (e.key === 'Escape') {
        e.preventDefault();
        setConfirm(null);
      }
      return;
    }
    if (!shown.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, shown.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setActive(-1);
      setHiddenFor(title);
    }
  };

  const list =
    confirm || shown.length ? (
      <MatchList
        matches={confirm ? [confirm] : shown}
        active={confirm ? 0 : active}
        forDate={forDate}
        confirming={!!confirm}
        onPick={pick}
        onAddNew={addNew}
        onCancel={() => setConfirm(null)}
      />
    ) : null;

  return { submit, onKeyDown, list };
}

function MatchList({
  matches,
  active,
  forDate,
  confirming,
  onPick,
  onAddNew,
  onCancel,
}: {
  matches: FoundMatch[];
  active: number;
  forDate: IsoDate | null;
  confirming: boolean;
  onPick: (m: FoundMatch) => void;
  onAddNew: () => void;
  onCancel: () => void;
}) {
  const { user } = useDevice();
  const today = useTaskActions().today();
  const forToday = forDate === today;
  const there = confirming && alreadyThere(matches[0].task, forDate);
  return (
    <Box
      role="region"
      aria-label="Tasks you already have"
      aria-live="polite"
      sx={{
        borderRadius: '12px',
        border: 1,
        borderColor: confirming ? 'primary.main' : 'divider',
        bgcolor: 'background.paper',
        overflow: 'hidden',
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        component="p"
        sx={{ px: 1.5, pt: 1, pb: 0.5 }}
      >
        {confirming
          ? there
            ? `You already have this ${forToday ? 'on today' : 'task, and it’s open'}.`
            : 'You already have this task. Bring it back?'
          : 'You already have'}
      </Typography>
      {matches.map((m, i) => {
        const done = alreadyThere(m.task, forDate);
        const meta = [
          m.category?.name,
          whereItIs(m.task, today, user.timezone),
          repeatNote(m.task),
        ]
          .filter(Boolean)
          .join(' · ');
        return (
          <ButtonBase
            key={m.task.id}
            onClick={() => onPick(m)}
            aria-label={`${m.task.title}. ${meta}. ${
              done ? 'Already there' : 'Bring back'
            }`}
            sx={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              px: 1.5,
              py: 1,
              textAlign: 'left',
              bgcolor: i === active ? 'action.hover' : undefined,
              '&:hover': { bgcolor: 'action.hover' },
            }}
          >
            <CategoryIcon
              name={m.category?.icon}
              size={18}
              color={categoryLook.text}
            />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap>
                {m.task.title}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                noWrap
                component="p"
              >
                {meta}
              </Typography>
            </Box>
            {!confirming && (
              <Typography
                variant="caption"
                sx={{ color: 'primary.main', fontWeight: 500, flexShrink: 0 }}
              >
                {done
                  ? forToday
                    ? 'On today'
                    : 'Open'
                  : forToday
                    ? 'Do today'
                    : 'Bring back'}
              </Typography>
            )}
          </ButtonBase>
        );
      })}
      {confirming && (
        <Stack
          direction="row"
          spacing={1}
          sx={{ px: 1.5, pb: 1.25, pt: 0.5, justifyContent: 'flex-end' }}
        >
          <Button size="small" onClick={there ? onCancel : onAddNew}>
            {there ? 'Never mind' : 'Add a new one'}
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={() => (there ? onAddNew() : onPick(matches[0]))}
          >
            {there
              ? 'Add a new one'
              : forToday
                ? 'Bring it back for today'
                : 'Bring it back'}
          </Button>
        </Stack>
      )}
    </Box>
  );
}
