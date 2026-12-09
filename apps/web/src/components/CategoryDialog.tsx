import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { CategoryRow } from '@sage/shared';
import { type FormEvent, useRef, useState } from 'react';
import { categoryLook } from '../lib/categoryLook';
import { CATEGORY_ICONS } from '../lib/categoryIcons';
import { CategoryIcon } from './CategoryIcon';
import { RichTextField } from './richText/RichTextField';

export interface CategoryDraft {
  name: string;
  icon: string;
  description: string | null;
}

/**
 * One editor for a category, new or existing: its name, icon and
 * description, all in one place.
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
  // The description saves as you leave it, which can be on the way to
  // the Save button, so the latest is kept outside the render too.
  const description = useRef<string | null>(category?.description ?? null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), icon, description: description.current });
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
      slotProps={{ paper: { component: 'form', onSubmit: submit } as object }}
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
              Icon
            </Typography>
            <Box
              role="radiogroup"
              aria-label="Icon"
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))',
                gap: 1,
              }}
            >
              {CATEGORY_ICONS.map((n) => {
                const on = n === icon;
                return (
                  <ButtonBase
                    key={n}
                    role="radio"
                    aria-checked={on}
                    aria-label={n}
                    onClick={() => setIcon(n)}
                    sx={{
                      aspectRatio: '1',
                      borderRadius: '50%',
                      bgcolor: on ? categoryLook.tint : 'transparent',
                      outline: on ? 2 : 0,
                      outlineColor: categoryLook.text,
                      '&:hover': { bgcolor: categoryLook.tint },
                    }}
                  >
                    <CategoryIcon
                      name={n}
                      size={22}
                      color={categoryLook.text}
                    />
                  </ButtonBase>
                );
              })}
            </Box>
          </Stack>
          <Stack spacing={1}>
            <Typography variant="body2" color="text.secondary">
              Description
            </Typography>
            <RichTextField
              value={category?.description ?? null}
              onSave={(html) => (description.current = html)}
              placeholder="What belongs here, if it helps"
              label="Description"
              minLines={3}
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
