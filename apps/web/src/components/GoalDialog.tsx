import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  ListItemIcon,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { GOAL_TITLE_MAX, GOAL_WHY_MAX, type GoalRow } from '@sage/shared';
import { type FormEvent, useRef, useState } from 'react';
import { categoryLook } from '../lib/categoryLook';
import type { GoalDraft } from '../lib/taskActions';
import { useCategories } from '../lib/useTaskData';
import { CategoryIcon } from './CategoryIcon';
import { RichTextField } from './richText/RichTextField';

/**
 * One editor for a goal, new or existing: what it is, why it matters,
 * its category and a note. Goals have no dates: their tasks carry them.
 */
export function GoalDialog({
  goal,
  onClose,
  onSave,
}: {
  /** The goal to edit; leave out for a new one. */
  goal?: GoalRow;
  onClose: () => void;
  onSave: (v: GoalDraft) => void;
}) {
  const categories = useCategories() ?? [];
  const [title, setTitle] = useState(goal?.title ?? '');
  const [why, setWhy] = useState(goal?.why ?? '');
  const [categoryId, setCategoryId] = useState(goal?.categoryId ?? '');
  // The notes save as you leave them, which can be on the way to Save.
  const notes = useRef<string | null>(goal?.notes ?? null);
  const category =
    categories.find((c) => c.id === categoryId)?.id ?? categories[0]?.id ?? '';
  const ready = !!title.trim() && !!category;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    onSave({
      title: title.trim(),
      why: why.trim() || null,
      categoryId: category,
      notes: notes.current,
    });
    onClose();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      // The editor's own pop-ups (links, menus) live outside the dialog.
      disableEnforceFocus
      slotProps={{
        paper: { component: 'form', onSubmit: submit } as object,
      }}
    >
      <DialogTitle>{goal ? 'Edit goal' : 'New goal'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            autoFocus={!goal}
            label="What are you working toward?"
            placeholder="Run a 5K"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            slotProps={{ htmlInput: { maxLength: GOAL_TITLE_MAX } }}
            fullWidth
          />
          <TextField
            label="Why it matters"
            placeholder="A line to come back to on harder days"
            value={why}
            onChange={(e) => setWhy(e.target.value)}
            slotProps={{ htmlInput: { maxLength: GOAL_WHY_MAX } }}
            multiline
            minRows={2}
            fullWidth
          />
          <TextField
            select
            label="Category"
            value={category}
            onChange={(e) => setCategoryId(e.target.value)}
            fullWidth
          >
            {categories.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                <Stack direction="row" sx={{ alignItems: 'center' }}>
                  <ListItemIcon sx={{ minWidth: 32 }}>
                    <CategoryIcon
                      name={c.icon}
                      size={18}
                      color={categoryLook.text}
                    />
                  </ListItemIcon>
                  {c.name}
                </Stack>
              </MenuItem>
            ))}
          </TextField>
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              Notes
            </Typography>
            <RichTextField
              value={goal?.notes ?? null}
              onSave={(html) => (notes.current = html)}
              placeholder="Plans, links, how you'll know you're there"
              label="Notes"
              minLines={3}
            />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!ready}>
          {goal ? 'Save' : 'Add goal'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
