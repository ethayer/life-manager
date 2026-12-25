import { Box, Button, Card, Collapse, InputBase } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CaretDownIcon, FlowerLotusIcon } from '@phosphor-icons/react';
import { TODAY_NOTE_MAX } from '@sage/shared';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useUser } from '../lib/session';
import { useTodayNoteOpen } from '../lib/todayNoteFold';
import { useTaskActions, useTodayNote } from '../lib/useTaskData';
import { sage } from '../theme/tokens';

/** A pause in typing this long saves the note. */
const SAVE_AFTER_MS = 800;

const FOLD_MS = 420;
const FOLD_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** One pace for every part of the fold, so box and line read as one thing. */
const moves = (...props: string[]) =>
  props.map((p) => `${p} ${FOLD_MS}ms ${FOLD_EASE}`).join(', ');

/**
 * "Keep in Mind": your own words at the top of Today, the same day after
 * day until you change them. It saves as you type; while you're writing,
 * changes from your other devices wait until you're done. Its name folds it
 * to a quiet line and back.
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
  const [open, toggle] = useTodayNoteOpen();
  const labelId = useId();
  const bodyId = useId();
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
        // Open, a yellow card; folded, the card melts away and leaves a line
        // like Completed Today. Everything moves together.
        px: open ? 1 : 0,
        pt: open ? 0.5 : 0,
        // The same yellow in every theme, so the words on it stay dark too.
        bgcolor: open ? sage.sun : alpha(sage.sun, 0),
        color: open ? sage.ink : 'text.secondary',
        ...(!open && { boxShadow: 'none' }),
        transition: moves('padding', 'background-color', 'box-shadow', 'color'),
        '&:has(textarea:focus, button:focus-visible)': (t) => ({
          boxShadow: `0 0 0 2px ${t.palette.primary.main}`,
        }),
      }}
    >
      <Box component="h2" sx={{ m: 0, display: 'flex' }}>
        <Button
          color="inherit"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={bodyId}
          endIcon={
            <CaretDownIcon
              size={16}
              style={{
                transform: open ? 'rotate(180deg)' : undefined,
                transition: moves('transform'),
              }}
            />
          }
          startIcon={<FlowerLotusIcon size={18} weight="duotone" />}
          disableRipple
          // The whole line toggles, with the chevron at its right end. No
          // shape behind it on hover, which the card would clip: the
          // chevron comes forward instead.
          sx={{
            flex: 1,
            mx: -1,
            '&:hover': { bgcolor: 'transparent' },
            '& .MuiButton-startIcon': { ml: 0 },
            '& .MuiButton-endIcon': {
              ml: 'auto',
              mr: 0,
              transition: 'opacity 150ms',
            },
            // Touch screens have no hover, so there it stays in full.
            '@media (hover: hover)': {
              '&:not(:hover) .MuiButton-endIcon': { opacity: 0.6 },
            },
          }}
        >
          <span id={labelId}>Keep in Mind</span>
        </Button>
      </Box>
      <Collapse in={open} timeout={FOLD_MS} easing={FOLD_EASE} id={bodyId}>
        <Box
          sx={{
            px: 1.5,
            pb: 2,
            color: sage.ink,
            opacity: open ? 1 : 0,
            transition: moves('opacity'),
          }}
        >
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
            inputProps={{
              'aria-labelledby': labelId,
              maxLength: TODAY_NOTE_MAX,
            }}
            sx={{
              p: 0,
              color: 'inherit',
              '& textarea::placeholder': { opacity: 0.7 },
            }}
          />
        </Box>
      </Collapse>
    </Card>
  );
}
