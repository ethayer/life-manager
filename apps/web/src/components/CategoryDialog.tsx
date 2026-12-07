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
} from '@mui/material';
import type { CategoryRow } from '@sage/shared';
import { type FormEvent, useState } from 'react';
import { categoryLook } from '../lib/categoryLook';
import { CATEGORY_ICONS } from '../lib/categoryIcons';
import { CategoryIcon } from './CategoryIcon';

export type CategoryDialogMode = 'new' | 'rename' | 'icon';

/** New category, Rename, or Change icon: one small dialog for each. */
export function CategoryDialog({
  mode,
  category,
  onClose,
  onSave,
}: {
  mode: CategoryDialogMode;
  category?: CategoryRow;
  onClose: () => void;
  onSave: (v: { name: string; icon: string }) => void;
}) {
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? 'Leaf');
  const showName = mode !== 'icon';
  const showIcons = mode !== 'rename';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), icon });
    onClose();
  };
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { component: 'form', onSubmit: submit } as object }}
    >
      <DialogTitle>
        {mode === 'new'
          ? 'New category'
          : mode === 'rename'
            ? 'Rename'
            : 'Change icon'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          {showName && (
            <TextField
              autoFocus
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 80 } }}
              fullWidth
            />
          )}
          {showIcons && (
            <Box
              role="radiogroup"
              aria-label="Icon"
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(6, 1fr)',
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
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="contained" disabled={!name.trim()}>
          {mode === 'new' ? 'Add' : 'Save'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
