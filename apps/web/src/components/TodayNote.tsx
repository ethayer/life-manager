import { Card, InputBase, Stack, Typography } from '@mui/material';
import { FlowerLotusIcon } from '@phosphor-icons/react';
import { TODAY_NOTE_MAX } from '@sage/shared';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useUser } from '../lib/session';
import { useTaskActions, useTodayNote } from '../lib/useTaskData';
import { sage } from '../theme/tokens';

/** A pause in typing this long saves the note. */
const SAVE_AFTER_MS = 800;

/**
 * "Keep in Mind": your own words at the top of Today, the same day after
 * day until you change them. It saves as you type; while you're writing,
 * changes from your other devices wait until you're done.
 */
export function TodayNote() {
  const user = useUser();
  const stored = useTodayNote();
  // Wait for the note, so typing never starts from a blank that isn't.
  if (stored === undefined) return null;
  // Looking at someone else's Today: nothing to show if they wrote nothing.
  if (user.viewedBy && !stored) return null;
  return <NoteCard key={user.id} stored={stored} readOnly={!!user.viewedBy} />;
}

function NoteCard({ stored, readOnly }: { stored: string; readOnly: boolean }) {
  const { setTodayNote } = useTaskActions();
  const labelId = useId();
  const [draft, setDraft] = useState(stored);
  const [seen, setSeen] = useState(stored);
  const [editing, setEditing] = useState(false);
  if (stored !== seen && !editing) {
    setSeen(stored);
    setDraft(stored);
  }

  /** Words typed and not saved yet, or null. */
  const unsaved = useRef<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const save = useCallback(() => {
    window.clearTimeout(timer.current);
    if (unsaved.current === null) return;
    const text = unsaved.current;
    unsaved.current = null;
    void setTodayNote(text);
  }, [setTodayNote]);

  // Leaving Today or putting the app away keeps the last words too.
  useEffect(() => {
    const hidden = () => document.visibilityState === 'hidden' && save();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', save);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [save]);

  return (
    <Card
      component="section"
      aria-labelledby={labelId}
      sx={{
        px: 2.5,
        py: 2,
        // The same yellow in every theme, so the words on it stay dark too.
        bgcolor: sage.cream,
        color: sage.ink,
        transition: 'box-shadow 200ms',
        '&:focus-within': (t) => ({
          boxShadow: `0 0 0 2px ${t.palette.primary.main}`,
        }),
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
        <FlowerLotusIcon size={18} weight="duotone" aria-hidden />
        <Typography id={labelId} variant="body2" component="h2">
          Keep in Mind
        </Typography>
      </Stack>
      <InputBase
        multiline
        fullWidth
        value={draft}
        readOnly={readOnly}
        placeholder="Something to see here every day…"
        onFocus={() => setEditing(true)}
        onChange={(e) => {
          setDraft(e.target.value);
          unsaved.current = e.target.value;
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(save, SAVE_AFTER_MS);
        }}
        onBlur={() => {
          // Nothing left to save: show what's stored, which another device
          // may have changed meanwhile.
          if (unsaved.current === null) setDraft(stored);
          else setSeen(stored);
          save();
          setEditing(false);
        }}
        inputProps={{ 'aria-labelledby': labelId, maxLength: TODAY_NOTE_MAX }}
        sx={{
          p: 0,
          color: 'inherit',
          '& textarea::placeholder': { opacity: 0.7 },
        }}
      />
    </Card>
  );
}
