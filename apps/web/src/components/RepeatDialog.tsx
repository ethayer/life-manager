import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  Drawer,
  FormControlLabel,
  IconButton,
  MenuItem,
  Radio,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
  type SxProps,
  type Theme,
} from '@mui/material';
import { CalendarBlankIcon, MinusIcon, PlusIcon } from '@phosphor-icons/react';
import {
  addInterval,
  daysInMonth,
  firstOccurrence,
  formatSchedule,
  type IsoDate,
  LAST_DAY,
  NTH,
  parseSchedule,
  parts,
  RepeatMode,
  RepeatUnit,
  type Schedule,
  type TaskPatch,
  type TaskRow,
  upcoming,
  weekday,
} from '@sage/shared';
import { type ReactNode, useState } from 'react';
import { shortDate } from '../lib/dueLabel';
import { nativePickerNeedsLooseFocus } from '../lib/nativePicker';
import { sage } from '../theme/tokens';

type Freq = Schedule['freq'];
type MonthBy = 'day' | 'weekday';
type FirstDue = 'today' | 'interval' | 'pick';

const FREQ_UNITS: Array<{ value: Freq; one: string; many: string }> = [
  { value: 'daily', one: 'day', many: 'days' },
  { value: 'weekly', one: 'week', many: 'weeks' },
  { value: 'monthly', one: 'month', many: 'months' },
  { value: 'yearly', one: 'year', many: 'years' },
];
const UNITS = Object.values(RepeatUnit);
const MONTH_NAMES = Array.from({ length: 12 }, (_, i) =>
  new Date(Date.UTC(2000, i, 1)).toLocaleDateString(undefined, {
    month: 'long',
    timeZone: 'UTC',
  }),
);
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
// "first" … "fourth", then "last", as the menu lists them.
const NTH_CHOICES = [1, 2, 3, 4, LAST_DAY];
const MODES: Array<{ value: RepeatMode; label: string }> = [
  { value: RepeatMode.None, label: 'Doesn’t repeat' },
  { value: RepeatMode.Schedule, label: 'On set dates' },
  { value: RepeatMode.Interval, label: 'After I finish it' },
];

const plural = (n: number, one: string) => (n === 1 ? one : `${one}s`);
const later = (n: number, unit: RepeatUnit) =>
  n === 1 ? `a ${unit}` : `${n} ${unit}s`;

/** Which week of the month a date is in, counting a fifth week as "last". */
const nthOf = (date: IsoDate) => {
  const n = Math.ceil(parts(date).d / 7);
  return n > 4 ? LAST_DAY : n;
};

/**
 * Two kinds of repeat, named by what decides the next date: the calendar
 * ("On set dates") or the last time you did it ("After I finish it").
 * A bottom sheet on phones, a dialog on wider screens.
 */
export function RepeatDialog({
  task,
  today,
  open,
  onClose,
  onSave,
}: {
  task: TaskRow;
  today: IsoDate;
  open: boolean;
  onClose: () => void;
  onSave: (patch: TaskPatch) => void;
}) {
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('md'));

  // Schedules start from the due date, or today if that has passed.
  const base = task.dueDate && task.dueDate > today ? task.dueDate : today;
  const parsed = task.repeatRule ? parseSchedule(task.repeatRule) : null;
  // Monthly and yearly share the "On day" / "On the first Saturday" choice.
  const monthly =
    parsed?.freq === 'monthly' || parsed?.freq === 'yearly' ? parsed : null;

  const [mode, setMode] = useState<RepeatMode>(task.repeatMode);
  const [freq, setFreq] = useState<Freq>(parsed?.freq ?? 'weekly');
  const [every, setEvery] = useState(
    parsed && 'interval' in parsed ? parsed.interval : 1,
  );
  const [afterEvery, setAfterEvery] = useState(task.repeatEvery ?? 3);
  const [days, setDays] = useState<number[]>(
    parsed?.freq === 'weekly' ? parsed.days : [weekday(base)],
  );
  const [monthBy, setMonthBy] = useState<MonthBy>(
    monthly && 'nth' in monthly ? 'weekday' : 'day',
  );
  const [monthDay, setMonthDay] = useState(
    monthly && 'day' in monthly ? monthly.day : parts(base).d,
  );
  const [nth, setNth] = useState(
    monthly && 'nth' in monthly ? monthly.nth : nthOf(base),
  );
  const [nthDay, setNthDay] = useState(
    monthly && 'nth' in monthly ? monthly.weekday : weekday(base),
  );
  const [month, setMonth] = useState(
    parsed?.freq === 'yearly' ? parsed.month : parts(base).m,
  );
  const [unit, setUnit] = useState<RepeatUnit>(
    task.repeatUnit ?? RepeatUnit.Day,
  );
  const due = task.dueDate;
  const [firstDue, setFirstDue] = useState<FirstDue>(
    due && due > today ? 'pick' : 'today',
  );
  const [pickDate, setPickDate] = useState<IsoDate>(
    due && due > today ? due : today,
  );

  const schedule = (): Schedule => {
    const interval = Math.max(1, every);
    const on = monthBy === 'day' ? { day: monthDay } : { nth, weekday: nthDay };
    switch (freq) {
      case 'daily':
        return { freq, interval };
      case 'weekly':
        return { freq, interval, days: [...days].sort() };
      case 'monthly':
        return { freq, interval, ...on };
      case 'yearly':
        return { freq, interval, month, ...on };
    }
  };

  // Days to offer: all 31 for monthly; the chosen month's days for yearly.
  const gridDays = freq === 'yearly' ? daysInMonth(2024, month) : 31;
  // Days past this fall on the last day in some months (or years).
  const shortest = freq === 'yearly' ? daysInMonth(2023, month) : 28;

  const firstDueDate = (): IsoDate =>
    firstDue === 'today'
      ? today
      : firstDue === 'interval'
        ? addInterval(today, afterEvery, unit)
        : pickDate;

  const save = () => {
    if (mode === RepeatMode.None) {
      onSave({
        repeatMode: mode,
        repeatRule: null,
        repeatEvery: null,
        repeatUnit: null,
      });
    } else if (mode === RepeatMode.Schedule) {
      const s = schedule();
      const rule = formatSchedule(s);
      // Leave the due date alone when nothing changed.
      if (task.repeatMode !== mode || task.repeatRule !== rule) {
        onSave({
          repeatMode: mode,
          repeatRule: rule,
          repeatEvery: null,
          repeatUnit: null,
          dueDate: firstOccurrence(s, base),
        });
      }
    } else {
      onSave({
        repeatMode: mode,
        repeatRule: null,
        repeatEvery: afterEvery,
        repeatUnit: unit,
        dueDate: firstDueDate(),
      });
    }
    onClose();
  };

  const preview = (() => {
    if (mode === RepeatMode.Schedule) {
      const dates = upcoming(schedule(), base, 3);
      return `Next: ${dates.map((d) => shortDate(d, today)).join(' · ')}`;
    }
    if (mode === RepeatMode.Interval) {
      const first = firstDueDate();
      const next = shortDate(addInterval(first, afterEvery, unit), today);
      return first === today
        ? `If you finish it today, the next one is due ${next}.`
        : `If you finish it on ${shortDate(first, today)}, the next one is due ${next}.`;
    }
    return null;
  })();

  const content = (
    <Stack spacing={2}>
      <Typography variant="h3" component="h2" id="repeat-title">
        Repeat
      </Typography>

      <Segmented value={mode} onChange={setMode} />

      {mode === RepeatMode.Schedule && (
        <>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography>Every</Typography>
            <Stepper value={every} max={99} onChange={setEvery} />
            <UnitSelect
              value={freq}
              onChange={(v) => setFreq(v as Freq)}
              options={FREQ_UNITS.map((f) => ({
                value: f.value,
                label: every === 1 ? f.one : f.many,
              }))}
            />
          </Stack>

          {freq === 'weekly' && (
            <Stack
              direction="row"
              role="group"
              aria-label="Days of the week"
              sx={{ justifyContent: 'space-between' }}
            >
              {DAY_LETTERS.map((letter, i) => {
                const on = days.includes(i);
                return (
                  <ButtonBase
                    key={i}
                    aria-pressed={on}
                    aria-label={DAY_NAMES[i]}
                    onClick={() =>
                      setDays((prev) =>
                        on
                          ? prev.length > 1
                            ? prev.filter((d) => d !== i)
                            : prev
                          : [...prev, i],
                      )
                    }
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: '50%',
                      typography: 'body2',
                      ...(on
                        ? { bgcolor: 'primary.main', color: 'text.primary' }
                        : {
                            bgcolor: 'background.default',
                            color: 'text.secondary',
                            '&:hover': { bgcolor: sage.primaryTint },
                          }),
                    }}
                  >
                    {letter}
                  </ButtonBase>
                );
              })}
            </Stack>
          )}

          {freq === 'yearly' && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography>In</Typography>
              <UnitSelect
                label="Month"
                value={String(month)}
                onChange={(v) => {
                  const m = Number(v);
                  setMonth(m);
                  // Feb 30 isn't a day; keep it on the month's end instead.
                  if (monthDay > daysInMonth(2024, m)) setMonthDay(LAST_DAY);
                }}
                options={MONTH_NAMES.map((name, i) => ({
                  value: String(i + 1),
                  label: name,
                }))}
              />
            </Stack>
          )}

          {(freq === 'monthly' || freq === 'yearly') && (
            <Stack spacing={1} useFlexGap>
              <FormControlLabel
                control={
                  <Radio
                    checked={monthBy === 'day'}
                    onChange={() => setMonthBy('day')}
                  />
                }
                label="On day"
                sx={{ mr: 0 }}
              />
              <Box
                role="radiogroup"
                aria-label="Day of month"
                sx={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 0.5,
                  pl: 3.5,
                  opacity: monthBy === 'day' ? 1 : 0.55,
                }}
              >
                {[
                  ...Array.from({ length: gridDays }, (_, i) => i + 1),
                  LAST_DAY,
                ].map((d) => {
                  const on = monthBy === 'day' && monthDay === d;
                  return (
                    <ButtonBase
                      key={d}
                      role="radio"
                      aria-checked={on}
                      aria-label={d === LAST_DAY ? 'Last day' : `Day ${d}`}
                      onClick={() => {
                        setMonthBy('day');
                        setMonthDay(d);
                      }}
                      sx={{
                        height: 32,
                        borderRadius: 999,
                        typography: 'body2',
                        fontVariantNumeric: 'tabular-nums',
                        ...(on
                          ? { bgcolor: 'primary.main', color: 'text.primary' }
                          : {
                              color: 'text.primary',
                              '&:hover': { bgcolor: 'background.default' },
                            }),
                      }}
                    >
                      {d === LAST_DAY ? 'Last' : d}
                    </ButtonBase>
                  );
                })}
              </Box>
              {monthBy === 'day' && monthDay > shortest && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ pl: 3.5 }}
                >
                  {freq === 'yearly'
                    ? 'In other years, it falls on February 28.'
                    : 'In shorter months, it falls on the last day.'}
                </Typography>
              )}
              <Stack
                direction="row"
                sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
              >
                <FormControlLabel
                  control={
                    <Radio
                      checked={monthBy === 'weekday'}
                      onChange={() => setMonthBy('weekday')}
                    />
                  }
                  label="On the"
                  sx={{ mr: 0 }}
                />
                <UnitSelect
                  small
                  label="Which week"
                  value={String(nth)}
                  onChange={(v) => {
                    setMonthBy('weekday');
                    setNth(Number(v));
                  }}
                  options={NTH_CHOICES.map((n) => ({
                    value: String(n),
                    label: NTH[n === LAST_DAY ? 0 : n]!,
                  }))}
                />
                <UnitSelect
                  small
                  label="Day of the week"
                  value={String(nthDay)}
                  onChange={(v) => {
                    setMonthBy('weekday');
                    setNthDay(Number(v));
                  }}
                  options={DAY_NAMES.map((name, i) => ({
                    value: String(i),
                    label: name,
                  }))}
                />
              </Stack>
            </Stack>
          )}
        </>
      )}

      {mode === RepeatMode.Interval && (
        <>
          <Stack spacing={1}>
            <Stack
              direction="row"
              sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}
            >
              <Stepper value={afterEvery} max={999} onChange={setAfterEvery} />
              <UnitSelect
                value={unit}
                onChange={(v) => setUnit(v as RepeatUnit)}
                options={UNITS.map((u) => ({
                  value: u,
                  label: plural(afterEvery, u),
                }))}
              />
              <Typography>after I finish it</Typography>
            </Stack>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ textWrap: 'pretty' }}
            >
              Each time you finish, the next one is due{' '}
              {later(afterEvery, unit)} later.
            </Typography>
          </Stack>

          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              First one due
            </Typography>
            <Stack
              direction="row"
              role="radiogroup"
              aria-label="First one due"
              sx={{ flexWrap: 'wrap', gap: 1 }}
            >
              <Pill
                on={firstDue === 'today'}
                onClick={() => setFirstDue('today')}
              >
                Today
              </Pill>
              <Pill
                on={firstDue === 'interval'}
                onClick={() => setFirstDue('interval')}
              >
                {afterEvery === 1 && unit === RepeatUnit.Day
                  ? 'Tomorrow'
                  : `In ${afterEvery} ${plural(afterEvery, unit)}`}
              </Pill>
              <Pill
                on={firstDue === 'pick'}
                onClick={() => setFirstDue('pick')}
              >
                Pick a date
              </Pill>
            </Stack>
            {firstDue === 'pick' && (
              <TextField
                type="date"
                size="small"
                value={pickDate}
                onChange={(e) => e.target.value && setPickDate(e.target.value)}
                slotProps={{ htmlInput: { 'aria-label': 'First due date' } }}
                sx={{ alignSelf: 'flex-start' }}
              />
            )}
          </Stack>
        </>
      )}

      {preview && (
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: 'center',
            bgcolor: sage.creamTint,
            color: 'text.primary',
            borderRadius: 1,
            px: 2,
            py: 1,
          }}
        >
          <CalendarBlankIcon
            size={20}
            color={sage.creamText}
            style={{ flexShrink: 0 }}
            aria-hidden
          />
          <Typography
            variant="body2"
            sx={{ fontVariantNumeric: 'tabular-nums', textWrap: 'pretty' }}
          >
            {preview}
          </Typography>
        </Stack>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 1,
          pt: 0.5,
        }}
      >
        <Button
          onClick={onClose}
          sx={{ minHeight: 48, color: 'text.secondary' }}
        >
          Cancel
        </Button>
        <Button variant="contained" onClick={save} sx={{ minHeight: 48 }}>
          Done
        </Button>
      </Box>
    </Stack>
  );

  return wide ? (
    <Dialog
      open={open}
      onClose={onClose}
      disableEnforceFocus={nativePickerNeedsLooseFocus}
      fullWidth
      maxWidth="xs"
      aria-labelledby="repeat-title"
      slotProps={{ paper: { sx: { borderRadius: '20px', p: 3 } } }}
    >
      {content}
    </Dialog>
  ) : (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      disableEnforceFocus={nativePickerNeedsLooseFocus}
      aria-labelledby="repeat-title"
      // Above the full-screen task page it opens from.
      sx={{ zIndex: 'modal' }}
      slotProps={{
        paper: {
          sx: {
            maxWidth: 448,
            mx: 'auto',
            maxHeight: '92dvh',
            borderRadius: '20px 20px 0 0',
            px: 2,
            pt: 1,
            pb: 'calc(24px + env(safe-area-inset-bottom))',
          },
        },
      }}
    >
      <Box
        aria-hidden
        sx={{
          width: 40,
          height: 4,
          borderRadius: 999,
          bgcolor: sage.primaryTint,
          mx: 'auto',
          mb: 2,
          flexShrink: 0,
        }}
      />
      {content}
    </Drawer>
  );
}

function Segmented({
  value,
  onChange,
}: {
  value: RepeatMode;
  onChange: (v: RepeatMode) => void;
}) {
  return (
    <Box
      role="radiogroup"
      aria-label="Repeat type"
      sx={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 0.5,
        p: 0.5,
        bgcolor: 'background.default',
        borderRadius: 1,
      }}
    >
      {MODES.map((m) => {
        const on = m.value === value;
        return (
          <ButtonBase
            key={m.value}
            role="radio"
            aria-checked={on}
            onClick={() => onChange(m.value)}
            sx={{
              px: 0.5,
              py: 0.75,
              borderRadius: 1,
              typography: 'body2',
              textAlign: 'center',
              ...(on
                ? {
                    bgcolor: 'background.paper',
                    color: 'text.primary',
                    boxShadow: '0 1px 2px rgba(31, 42, 31, 0.08)',
                  }
                : {
                    color: 'text.secondary',
                    '&:hover': { color: 'text.primary' },
                  }),
            }}
          >
            {m.label}
          </ButtonBase>
        );
      })}
    </Box>
  );
}

function Stepper({
  value,
  max,
  onChange,
}: {
  value: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const btn: SxProps<Theme> = {
    width: 28,
    height: 28,
    borderRadius: 1,
    color: 'text.secondary',
    '&:hover': { bgcolor: 'background.paper', color: 'text.primary' },
  };
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        gap: 0.5,
        p: 0.5,
        bgcolor: 'background.default',
        borderRadius: 1,
      }}
    >
      <IconButton
        aria-label="Fewer"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        sx={btn}
      >
        <MinusIcon size={14} />
      </IconButton>
      <Typography
        aria-live="polite"
        sx={{
          minWidth: 24,
          textAlign: 'center',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </Typography>
      <IconButton
        aria-label="More"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        sx={btn}
      >
        <PlusIcon size={14} />
      </IconButton>
    </Stack>
  );
}

function UnitSelect({
  value,
  onChange,
  options,
  label = 'Unit',
  small,
}: {
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  label?: string;
  small?: boolean;
}) {
  return (
    <TextField
      select
      size="small"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      slotProps={{ htmlInput: { 'aria-label': label } }}
      sx={{
        '& .MuiOutlinedInput-root': {
          bgcolor: 'rgba(231, 239, 226, 0.6)',
          typography: small ? 'body2' : 'body1',
        },
        '& .MuiOutlinedInput-notchedOutline': { borderColor: sage.primaryTint },
        // Same height as the stepper beside it.
        '& .MuiSelect-select': { py: '5px' },
      }}
    >
      {options.map((o) => (
        <MenuItem key={o.value} value={o.value}>
          {o.label}
        </MenuItem>
      ))}
    </TextField>
  );
}

function Pill({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <ButtonBase
      role="radio"
      aria-checked={on}
      onClick={onClick}
      sx={{
        px: 2,
        py: 0.5,
        borderRadius: 1,
        typography: 'body2',
        minHeight: 32,
        ...(on
          ? { bgcolor: 'primary.main', color: 'text.primary' }
          : {
              bgcolor: 'background.default',
              color: 'text.primary',
              '&:hover': { bgcolor: sage.primaryTint },
            }),
      }}
    >
      {children}
    </ButtonBase>
  );
}
