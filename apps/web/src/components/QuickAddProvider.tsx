import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  InputBase,
  Typography,
  Dialog,
  DialogActions,
  DialogContent,
  Snackbar,
  Stack,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { type FormEvent, type ReactNode, useState } from 'react';
import { type QuickAddOptions, QuickAddContext } from '../lib/quickAdd';
import { useCategories, useOpenTask, useTaskActions } from '../lib/useTaskData';
import { categoryLook } from '../lib/categoryLook';
import { sage } from '../theme/tokens';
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

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save(false);
  };

  /** Adds it; with details, opens it in the editor straight away. */
  const save = async (details: boolean) => {
    if (!title.trim() || !categoryId) return;
    localStorage.setItem(LAST_CATEGORY, categoryId);
    const id = await actions.create({
      title,
      categoryId,
      dueDate: when === 'today' ? actions.today() : null,
    });
    setOpen(false);
    if (details) openTask(id);
    else setAdded({ id, title: title.trim() });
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
        <DialogContent sx={{ pt: 3 }}>
          <Stack spacing={2.5}>
            <Typography variant="body2" color="text.secondary">
              New task
            </Typography>
            <InputBase
              autoFocus
              placeholder="What would you like to do?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              inputProps={{ maxLength: 300, 'aria-label': 'Title' }}
              sx={{
                fontFamily: (t) => t.typography.h2.fontFamily,
                fontSize: '1.75rem',
                lineHeight: 1.25,
              }}
            />
            <Stack spacing={1}>
              <Typography variant="body2" color="text.secondary">
                Category
              </Typography>
              <Box
                role="radiogroup"
                aria-label="Category"
                sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
              >
                {categories.map((c) => {
                  const on = c.id === categoryId;
                  const look = categoryLook(c.color);
                  return (
                    <Chip
                      key={c.id}
                      role="radio"
                      aria-checked={on}
                      icon={
                        <CategoryIcon
                          name={c.icon}
                          size={16}
                          color={look.text}
                        />
                      }
                      label={c.name}
                      onClick={() => setCategoryId(c.id)}
                      sx={{
                        borderRadius: 1,
                        bgcolor: on ? look.tint : 'transparent',
                        color: on ? sage.ink : 'text.secondary',
                        border: 1,
                        borderColor: on ? look.text : 'divider',
                        '&:hover': { bgcolor: look.tint },
                        '& .MuiChip-icon': { ml: 1 },
                      }}
                    />
                  );
                })}
              </Box>
            </Stack>
            <Stack spacing={1}>
              <Typography variant="body2" color="text.secondary">
                When
              </Typography>
              <Box
                role="group"
                aria-label="When"
                sx={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  gap: 0.5,
                  p: 0.5,
                  borderRadius: 1,
                  bgcolor: 'background.default',
                }}
              >
                {(['today', 'someday'] as const).map((v) => (
                  <ButtonBase
                    key={v}
                    aria-pressed={when === v}
                    onClick={() => setWhen(v)}
                    sx={{
                      px: 1.5,
                      py: 0.5,
                      borderRadius: 1,
                      typography: 'body2',
                      color: when === v ? 'text.primary' : 'text.secondary',
                      bgcolor: when === v ? 'background.paper' : 'transparent',
                      boxShadow:
                        when === v
                          ? '0 1px 3px rgba(31, 42, 31, 0.12)'
                          : 'none',
                    }}
                  >
                    {v === 'today' ? 'Today' : 'Someday'}
                  </ButtonBase>
                ))}
              </Box>
            </Stack>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button
            onClick={() => setOpen(false)}
            sx={{ mr: 'auto', color: 'text.secondary' }}
          >
            Cancel
          </Button>
          <Button
            variant="outlined"
            disabled={!title.trim() || !categoryId}
            onClick={() => void save(true)}
            sx={{
              color: 'text.primary',
              borderColor: 'rgba(122, 150, 119, 0.6)',
              whiteSpace: 'nowrap',
              px: 2,
            }}
          >
            Add details
          </Button>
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
