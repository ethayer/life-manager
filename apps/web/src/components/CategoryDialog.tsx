import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  type CategoryRow,
  DEFAULT_ICON_WEIGHT,
  type IconWeight,
} from '@sage/shared';
import { type FormEvent, useRef, useState } from 'react';
import { IconPicker } from './IconPicker';
import { RichTextField } from './richText/RichTextField';

export interface CategoryDraft {
  name: string;
  icon: string;
  iconWeight: IconWeight;
  description: string | null;
  notes: string | null;
}

/**
 * One editor for a category, new or existing: its name, description,
 * notes and icon, all in one place.
 */
export function CategoryDialog({
  category,
  onClose,
  onSave,
}: {
  /** The category to edit; leave out for a new one. */
  category?: CategoryRow;
  onClose: () => void;
  onSave: (v: CategoryDraft) => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? 'Leaf');
  const [iconWeight, setIconWeight] = useState<IconWeight>(
    category?.iconWeight ?? DEFAULT_ICON_WEIGHT,
  );
  // The description saves as you leave it, which can be on the way to
  // the Save button, so the latest is kept outside the render too.
  const description = useRef<string | null>(category?.description ?? null);
  const notes = useRef<string | null>(category?.notes ?? null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      icon,
      iconWeight,
      description: description.current,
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
        paper: {
          component: 'form',
          onSubmit: submit,
          // A steady size: the content scrolls inside it as the
          // description or the icons grow, so nothing jumps.
          sx: {
            height: {
              xs: 'calc(100% - 32px)',
              sm: 'min(760px, calc(100% - 64px))',
            },
          },
        } as object,
      }}
    >
      <DialogTitle>{category ? 'Edit category' : 'New category'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            autoFocus={!category}
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            slotProps={{ htmlInput: { maxLength: 80 } }}
            fullWidth
          />
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              Description
            </Typography>
            <RichTextField
              value={category?.description ?? null}
              onSave={(html) => (description.current = html)}
              placeholder="What belongs here, if it helps"
              label="Description"
              minLines={2}
              simple
            />
          </Stack>
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              Notes
            </Typography>
            <RichTextField
              value={category?.notes ?? null}
              onSave={(html) => (notes.current = html)}
              placeholder="Anything worth keeping: lists, links, reminders"
              label="Notes"
              minLines={4}
            />
          </Stack>
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              Icon
            </Typography>
            <IconPicker
              value={icon}
              weight={iconWeight}
              onChange={setIcon}
              onWeightChange={setIconWeight}
            />
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!name.trim()}>
          {category ? 'Save' : 'Add'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
