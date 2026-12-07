import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import {
  addDays,
  formatSchedule,
  type IsoDate,
  nextOccurrence,
  parseSchedule,
  parts,
  RepeatMode,
  RepeatUnit,
  type Schedule,
  type TaskPatch,
  type TaskRow,
  weekday,
} from '@sage/shared';
import { useState } from 'react';

type Freq = Schedule['freq'];
const FREQS: Array<{ value: Freq; one: string; many: string }> = [
  { value: 'daily', one: 'day', many: 'days' },
  { value: 'weekly', one: 'week', many: 'weeks' },
  { value: 'monthly', one: 'month', many: 'months' },
  { value: 'yearly', one: 'year', many: 'years' },
];
const UNITS = Object.values(RepeatUnit);
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Two kinds of repeat: on a schedule (finishing late snaps back to it) or
 * some time after it's done (counted from when you finish).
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
  const base = task.dueDate ?? today;
  const parsed = task.repeatRule ? parseSchedule(task.repeatRule) : null;
  const [mode, setMode] = useState<RepeatMode>(task.repeatMode);
  const [freq, setFreq] = useState<Freq>(parsed?.freq ?? 'weekly');
  const [every, setEvery] = useState(
    parsed && 'interval' in parsed ? parsed.interval : (task.repeatEvery ?? 1),
  );
  const [days, setDays] = useState<number[]>(
    parsed?.freq === 'weekly' ? parsed.days : [weekday(base)],
  );
  const [unit, setUnit] = useState<RepeatUnit>(
    task.repeatUnit ?? RepeatUnit.Week,
  );
  const { m, d } = parts(base);

  const schedule = (): Schedule => {
    const interval = Math.max(1, every || 1);
    switch (freq) {
      case 'daily':
        return { freq, interval };
      case 'weekly':
        return { freq, interval, days: [...days].sort() };
      case 'monthly':
        return { freq, interval, day: d };
      case 'yearly':
        return { freq, month: m, day: d };
    }
  };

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
      // Start on the first day the schedule falls on, from the due date.
      const start = nextOccurrence(s, addDays(base, -1), base);
      onSave({
        repeatMode: mode,
        repeatRule: formatSchedule(s),
        repeatEvery: null,
        repeatUnit: null,
        dueDate: start,
      });
    } else {
      onSave({
        repeatMode: mode,
        repeatRule: null,
        repeatEvery: Math.max(1, every || 1),
        repeatUnit: unit,
        dueDate: task.dueDate ?? today,
      });
    }
    onClose();
  };

  const label = (one: string, many: string) => (every === 1 ? one : many);
  const monthName = new Date(Date.UTC(2000, m - 1, 1)).toLocaleDateString(
    undefined,
    {
      month: 'long',
      timeZone: 'UTC',
    },
  );

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Repeat</DialogTitle>
      <DialogContent>
        <RadioGroup
          value={mode}
          onChange={(e) => setMode(e.target.value as RepeatMode)}
        >
          <FormControlLabel
            value={RepeatMode.None}
            control={<Radio />}
            label="Doesn’t repeat"
          />
          <FormControlLabel
            value={RepeatMode.Schedule}
            control={<Radio />}
            label="On a schedule"
          />
          <FormControlLabel
            value={RepeatMode.Interval}
            control={<Radio />}
            label="Some time after it’s done"
          />
        </RadioGroup>

        {mode === RepeatMode.Schedule && (
          <Stack spacing={2} sx={{ mt: 2 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography>Every</Typography>
              {freq !== 'yearly' && (
                <TextField
                  type="number"
                  size="small"
                  value={every}
                  onChange={(e) => setEvery(Number(e.target.value))}
                  slotProps={{
                    htmlInput: { min: 1, max: 99, 'aria-label': 'How often' },
                  }}
                  sx={{ width: 72 }}
                />
              )}
              <TextField
                select
                size="small"
                value={freq}
                onChange={(e) => setFreq(e.target.value as Freq)}
                slotProps={{ htmlInput: { 'aria-label': 'Unit' } }}
              >
                {FREQS.map((f) => (
                  <MenuItem key={f.value} value={f.value}>
                    {f.value === 'yearly' ? 'year' : label(f.one, f.many)}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
            {freq === 'weekly' && (
              <ToggleButtonGroup
                value={days}
                onChange={(_, next: number[]) => next.length && setDays(next)}
                aria-label="Days of the week"
                size="small"
              >
                {DAYS.map((label, i) => (
                  <ToggleButton
                    key={i}
                    value={i}
                    aria-label={DAY_NAMES[i]}
                    sx={{ width: 40 }}
                  >
                    {label}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            )}
            {freq === 'monthly' && (
              <Typography color="text.secondary">
                On day {d} of the month, from the due date.
              </Typography>
            )}
            {freq === 'yearly' && (
              <Typography color="text.secondary">
                On {monthName} {d}, from the due date.
              </Typography>
            )}
            <Typography variant="body2" color="text.secondary">
              If you finish late, the next one stays on the schedule.
            </Typography>
          </Stack>
        )}

        {mode === RepeatMode.Interval && (
          <Stack spacing={2} sx={{ mt: 2 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <TextField
                type="number"
                size="small"
                value={every}
                onChange={(e) => setEvery(Number(e.target.value))}
                slotProps={{
                  htmlInput: { min: 1, max: 999, 'aria-label': 'How many' },
                }}
                sx={{ width: 80 }}
              />
              <TextField
                select
                size="small"
                value={unit}
                onChange={(e) => setUnit(e.target.value as RepeatUnit)}
                slotProps={{ htmlInput: { 'aria-label': 'Unit' } }}
              >
                {UNITS.map((u) => (
                  <MenuItem key={u} value={u}>
                    {every === 1 ? u : `${u}s`}
                  </MenuItem>
                ))}
              </TextField>
              <Typography>after it’s done</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              The next date counts from the day you finish it.
            </Typography>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save}>
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}
