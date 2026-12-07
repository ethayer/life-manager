import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { type FormEvent, type ReactNode, useState } from 'react';
import { type QuickAddOptions, QuickAddContext } from '../lib/quickAdd';
import { useCategories, useOpenTask, useTaskActions } from '../lib/useTaskData';
import { CategoryIcon } from './CategoryIcon';

const LAST_CATEGORY = 'sage.lastCategory';

export function QuickAddProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const categories = useCategories() ?? [];
  const actions = useTaskActions();
  const { open: openTask } = useOpenTask();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [when, setWhen] = useState<'today' | 'someday'>('today');
  const [added, setAdded] = useState<{ id: string; title: string } | null>(
    null,
  );

  const show = (o: QuickAddOptions = {}) => {
    const last = localStorage.getItem(LAST_CATEGORY);
    const pick =
      o.categoryId ??
      (categories.some((c) => c.id === last) ? last! : categories[0]?.id) ??
      '';
    setTitle('');
    setCategoryId(pick);
    setWhen(o.someday ? 'someday' : 'today');
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !categoryId) return;
    localStorage.setItem(LAST_CATEGORY, categoryId);
    const id = await actions.create({
      title,
      categoryId,
      dueDate: when === 'today' ? actions.today() : null,
    });
    setAdded({ id, title: title.trim() });
    setOpen(false);
  };

  return (
    <QuickAddContext value={show}>
      {children}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullWidth
        maxWidth="sm"
        slotProps={{
          paper: {
            component: 'form',
            onSubmit: submit,
            sx: phone ? { m: 2, alignSelf: 'flex-start', mt: 8 } : undefined,
          } as object,
        }}
      >
        <DialogTitle>New task</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              autoFocus
              label="What would you like to do?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 300 } }}
              fullWidth
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                select
                label="Category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                sx={{ flex: 1 }}
              >
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: 'center' }}
                    >
                      <CategoryIcon name={c.icon} size={18} />
                      <span>{c.name}</span>
                    </Stack>
                  </MenuItem>
                ))}
              </TextField>
              <ToggleButtonGroup
                exclusive
                value={when}
                onChange={(_, v: 'today' | 'someday' | null) => v && setWhen(v)}
                aria-label="When"
              >
                <ToggleButton value="today">Today</ToggleButton>
                <ToggleButton value="someday">Someday</ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!title.trim() || !categoryId}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar
        open={!!added}
        autoHideDuration={4000}
        onClose={() => setAdded(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: 96, sm: 24 } }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setAdded(null)}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => {
                if (added) openTask(added.id);
                setAdded(null);
              }}
            >
              Details
            </Button>
          }
        >
          Added “{added?.title}”
        </Alert>
      </Snackbar>
    </QuickAddContext>
  );
}
