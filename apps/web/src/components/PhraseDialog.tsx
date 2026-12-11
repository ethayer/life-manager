import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  type AffirmationBucket,
  type AffirmationConditions,
  type AffirmationRow,
  fillPhrase,
  matches,
} from '@sage/shared';
import { type FormEvent, type ReactNode, useState } from 'react';
import { useMoment } from '../lib/kindWords';
import type { PhraseDraft } from '../lib/phraseActions';
import {
  DAY_STATES,
  DAYS,
  describeWhen,
  KIND_ONE,
  KINDS,
  SEASONS,
  TIMES,
  WEATHER,
  WEEKDAYS,
  WEEKEND,
} from '../lib/phraseWords';
import { useCategories } from '../lib/useTaskData';
import { sage } from '../theme/tokens';
import { CategoryIcon } from './CategoryIcon';
import { IconPicker } from './IconPicker';

/** The icon every phrase starts with. */
const LEAF = 'Leaf';

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Stack spacing={1}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
        {children}
      </Stack>
    </Stack>
  );
}

function Pick({
  label,
  on,
  onClick,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <Chip
      label={label}
      onClick={onClick}
      color={on ? 'primary' : 'default'}
      variant={on ? 'filled' : 'outlined'}
      aria-pressed={on}
    />
  );
}

/** Adds or takes away one value from a list rule. */
function toggle<T>(list: T[] | undefined, value: T): T[] {
  const now = list ?? [];
  return now.includes(value) ? now.filter((v) => v !== value) : [...now, value];
}

const sameSet = (a: number[] | undefined, b: number[]) =>
  (a ?? []).length === b.length && b.every((x) => a!.includes(x));

/**
 * One editor for a phrase, new or existing: the words, their kind, and
 * when they may show, as chips that read like a sentence.
 */
export function PhraseDialog({
  phrase,
  bucket = 'encouragement',
  onClose,
  onSave,
  onArchive,
}: {
  /** The phrase to edit; leave out for a new one. */
  phrase?: AffirmationRow;
  /** The kind a new phrase starts as. */
  bucket?: AffirmationBucket;
  onClose: () => void;
  onSave: (draft: PhraseDraft) => void;
  onArchive?: () => void;
}) {
  const [text, setText] = useState(phrase?.text ?? '');
  const [kind, setKind] = useState<AffirmationBucket>(phrase?.bucket ?? bucket);
  const [c, setC] = useState<AffirmationConditions>(phrase?.conditions ?? {});
  const [icon, setIcon] = useState(phrase?.icon ?? LEAF);
  const moment = useMoment();
  const categories = useCategories() ?? [];
  const categoryName = (id: string) =>
    categories.find((x) => x.id === id)?.name;
  const set = (change: AffirmationConditions) => setC({ ...c, ...change });

  const trimmed = text.trim();
  // The preview fills in placeholders with sample numbers when today has
  // none, so you can read how it will sound.
  const preview =
    moment && trimmed
      ? fillPhrase(trimmed, {
          ...moment,
          left: Math.max(moment.left, 2),
          streak: Math.max(moment.streak, 5),
        })
      : '';
  const showsNow =
    !!moment && !!trimmed && matches({ text: trimmed, conditions: c }, moment);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    onSave({
      text: trimmed,
      bucket: kind,
      conditions: c,
      enabled: phrase?.enabled ?? true,
      // The leaf is the default, so it isn't stored.
      icon: icon === LEAF ? null : icon,
    });
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { component: 'form', onSubmit: submit } as object }}
    >
      <DialogTitle>{phrase ? 'Edit phrase' : 'New phrase'}</DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ pt: 1 }}>
          <TextField
            autoFocus={!phrase}
            label="Phrase"
            value={text}
            onChange={(e) => setText(e.target.value)}
            multiline
            minRows={2}
            fullWidth
            slotProps={{ htmlInput: { maxLength: 300 } }}
            helperText="{name} is your first name, {left} what’s left today (“two things”), {days} days in a row."
          />
          <TextField
            select
            label="Kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as AffirmationBucket)}
            helperText={KINDS.find((k) => k.value === kind)?.hint}
          >
            {KINDS.map((k) => (
              <MenuItem key={k.value} value={k.value}>
                {KIND_ONE[k.value]}
              </MenuItem>
            ))}
          </TextField>

          {preview && (
            <Stack
              direction="row"
              spacing={1.5}
              aria-live="polite"
              sx={{
                alignItems: 'center',
                p: 2,
                borderRadius: '16px',
                bgcolor: sage.creamTint,
              }}
            >
              <Box sx={{ display: 'flex', flexShrink: 0 }}>
                <CategoryIcon
                  name={icon}
                  size={24}
                  weight="duotone"
                  color={sage.creamText}
                />
              </Box>
              <Stack spacing={0.25}>
                <Typography
                  sx={{
                    fontFamily: (t) => t.typography.h1.fontFamily,
                    fontSize: '1.125rem',
                    textWrap: 'pretty',
                  }}
                >
                  {preview}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {showsNow ? 'Could show right now' : 'Not right now'}
                </Typography>
              </Stack>
            </Stack>
          )}

          <Stack spacing={2.5}>
            <Box>
              <Typography variant="subtitle1">Show when</Typography>
              <Typography variant="body2" color="text.secondary">
                Leave a row untouched for any. Within a row, any choice fits.
              </Typography>
            </Box>
            <Typography
              aria-live="polite"
              sx={{
                p: 1.5,
                borderRadius: '12px',
                bgcolor: sage.blueTint,
                color: sage.ink,
                textWrap: 'pretty',
              }}
            >
              {describeWhen(c, categoryName)}
            </Typography>
            <ChipRow label="Time of day">
              {TIMES.map((o) => (
                <Pick
                  key={o.value}
                  label={o.label}
                  on={!!c.timesOfDay?.includes(o.value)}
                  onClick={() =>
                    set({ timesOfDay: toggle(c.timesOfDay, o.value) })
                  }
                />
              ))}
            </ChipRow>
            <ChipRow label="Days">
              <Pick
                label="Weekdays"
                on={sameSet(c.days, WEEKDAYS)}
                onClick={() =>
                  set({ days: sameSet(c.days, WEEKDAYS) ? [] : WEEKDAYS })
                }
              />
              <Pick
                label="Weekends"
                on={sameSet(c.days, WEEKEND)}
                onClick={() =>
                  set({ days: sameSet(c.days, WEEKEND) ? [] : WEEKEND })
                }
              />
              {DAYS.map((o) => (
                <Pick
                  key={o.value}
                  label={o.label}
                  on={!!c.days?.includes(o.value)}
                  onClick={() => set({ days: toggle(c.days, o.value) })}
                />
              ))}
            </ChipRow>
            <ChipRow label="How the day is going">
              {DAY_STATES.map((o) => (
                <Pick
                  key={o.value}
                  label={o.label}
                  on={!!c.dayStates?.includes(o.value)}
                  onClick={() =>
                    set({ dayStates: toggle(c.dayStates, o.value) })
                  }
                />
              ))}
            </ChipRow>
            <ChipRow label="Season">
              {SEASONS.map((o) => (
                <Pick
                  key={o.value}
                  label={o.label}
                  on={!!c.seasons?.includes(o.value)}
                  onClick={() => set({ seasons: toggle(c.seasons, o.value) })}
                />
              ))}
            </ChipRow>
            <ChipRow label="Weather">
              {WEATHER.map((o) => (
                <Pick
                  key={o.value}
                  label={o.label}
                  on={!!c.weather?.includes(o.value)}
                  onClick={() => set({ weather: toggle(c.weather, o.value) })}
                />
              ))}
            </ChipRow>
            {categories.length > 0 && (
              <ChipRow label="Categories">
                {categories.map((o) => (
                  <Pick
                    key={o.id}
                    label={o.name}
                    on={!!c.categoryIds?.includes(o.id)}
                    onClick={() =>
                      set({ categoryIds: toggle(c.categoryIds, o.id) })
                    }
                  />
                ))}
              </ChipRow>
            )}
            <ChipRow label="More">
              <Pick
                label="Something overdue"
                on={c.overdue === true}
                onClick={() =>
                  set({ overdue: c.overdue === true ? undefined : true })
                }
              />
              <Pick
                label="Nothing overdue"
                on={c.overdue === false}
                onClick={() =>
                  set({ overdue: c.overdue === false ? undefined : false })
                }
              />
              <Pick
                label="After letting something go"
                on={c.movedOn === true}
                onClick={() => set({ movedOn: c.movedOn ? undefined : true })}
              />
              <Pick
                label="A run of good days"
                on={c.showingUp === true}
                onClick={() =>
                  set({ showingUp: c.showingUp ? undefined : true })
                }
              />
            </ChipRow>
          </Stack>

          <Stack spacing={1}>
            <Typography variant="subtitle1">Icon</Typography>
            <IconPicker value={icon} onChange={setIcon} />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        {onArchive && (
          <Button
            color="inherit"
            sx={{ mr: 'auto', color: 'text.secondary' }}
            onClick={() => {
              onArchive();
              onClose();
            }}
          >
            Archive
          </Button>
        )}
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!trimmed}>
          {phrase ? 'Save' : 'Add'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
