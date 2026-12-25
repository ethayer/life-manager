import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  ListItemText,
  Menu,
  MenuItem,
  TextField,
} from '@mui/material';
import {
  addDays,
  HoldChoice,
  holdUntil,
  type IsoDate,
  type TaskRow,
} from '@sage/shared';
import { useState } from 'react';
import { useDevice } from '../lib/device';
import { holdLabel } from '../lib/dueLabel';
import { nativePickerNeedsLooseFocus } from '../lib/nativePicker';
import { useTaskActions } from '../lib/useTaskData';

const CHOICES: Array<{ choice: HoldChoice; label: string }> = [
  { choice: HoldChoice.LaterToday, label: 'Later today' },
  { choice: HoldChoice.Tomorrow, label: 'Tomorrow' },
  { choice: HoldChoice.ThisWeekend, label: 'This weekend' },
  { choice: HoldChoice.NextWeek, label: 'Next week' },
];

/**
 * The On Hold fly-out. A hold never moves the task's schedule. Given
 * onPick instead of a task, it only says when (a goal uses it that way).
 */
export function HoldMenu({
  task,
  onPick,
  anchor,
  onClose,
}: {
  task?: TaskRow;
  onPick?: (until: HoldChoice | IsoDate | null) => void;
  anchor: HTMLElement | null;
  onClose: () => void;
}) {
  const { user } = useDevice();
  const actions = useTaskActions();
  const [picking, setPicking] = useState(false);
  const today = actions.today();
  const [date, setDate] = useState<IsoDate>(addDays(today, 2));

  const hold = (until: HoldChoice | IsoDate | null) => {
    if (onPick) onPick(until);
    else if (task) void actions.hold(task, until);
    onClose();
    setPicking(false);
  };

  return (
    <>
      <Menu
        anchorEl={anchor}
        open={!!anchor && !picking}
        onClose={onClose}
        slotProps={{ list: { dense: true, 'aria-label': 'Put on hold until' } }}
      >
        {CHOICES.map(({ choice, label }) => (
          <MenuItem key={choice} onClick={() => hold(choice)}>
            <ListItemText
              primary={label}
              secondary={holdLabel(
                holdUntil(choice, user.timezone).toISOString(),
                user.timezone,
                today,
              )}
            />
          </MenuItem>
        ))}
        <MenuItem onClick={() => setPicking(true)}>
          <ListItemText primary="Pick a date…" />
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => hold(null)}>
          <ListItemText
            primary="No end date"
            secondary="Rests in On Hold until you bring it back"
          />
        </MenuItem>
      </Menu>
      <Dialog
        open={picking}
        disableEnforceFocus={nativePickerNeedsLooseFocus}
        onClose={() => {
          setPicking(false);
          onClose();
        }}
      >
        <DialogTitle>Hold until</DialogTitle>
        <DialogContent>
          <TextField
            type="date"
            label="Date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            slotProps={{ htmlInput: { min: addDays(today, 1) } }}
            helperText="It comes back at 8 AM that day."
            sx={{ mt: 1 }}
            fullWidth
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setPicking(false);
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={!date || date <= today}
            onClick={() => hold(date)}
          >
            Hold
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
