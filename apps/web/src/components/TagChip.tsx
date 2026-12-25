import { alpha, Chip, type ChipProps } from '@mui/material';
import { CheckIcon, XIcon } from '@phosphor-icons/react';

/**
 * A tag, always the same colour: tags have no colours of their own.
 *
 * - `on` (default): a tag a task has, softly filled.
 * - `on={false}`: outlined, as in the tag cloud.
 * - `selected` (a filter): makes it a toggle. Picked, it's solid sage with
 *   a check mark, so it can't be mistaken for one that isn't.
 *
 * Keyboard focus shows as a ring around the chip and never changes its
 * fill, so a focused chip doesn't look picked.
 */
export function TagChip({
  on = true,
  selected,
  onDelete,
  deleteLabel,
  sx,
  ...rest
}: Omit<ChipProps, 'variant' | 'color'> & {
  on?: boolean;
  /** Set for a filter toggle: whether it's picked. */
  selected?: boolean;
  deleteLabel?: string;
}) {
  const toggle = selected !== undefined;
  const picked = toggle && selected;
  const filled = toggle ? picked : on;
  return (
    <Chip
      size="small"
      variant={filled ? 'filled' : 'outlined'}
      icon={picked ? <CheckIcon size={14} weight="bold" /> : undefined}
      aria-pressed={toggle ? picked : undefined}
      onDelete={onDelete}
      deleteIcon={
        onDelete ? (
          <XIcon size={14} weight="bold" aria-label={deleteLabel} />
        ) : undefined
      }
      sx={[
        (t) => {
          const base = picked
            ? t.palette.primary.main
            : filled
              ? alpha(t.palette.primary.main, 0.18)
              : t.palette.background.paper;
          const hover = picked
            ? t.palette.primary.main
            : alpha(t.palette.primary.main, filled ? 0.28 : 0.1);
          return {
            height: 30,
            borderRadius: '15px',
            px: 0.25,
            typography: 'body2',
            color: picked ? t.palette.primary.contrastText : 'text.primary',
            fontWeight: picked ? 600 : 400,
            bgcolor: base,
            border: 1,
            borderColor: picked
              ? t.palette.primary.main
              : filled
                ? 'transparent'
                : alpha(t.palette.primary.main, 0.45),
            '& .MuiChip-icon': { color: 'inherit', ml: 1, mr: -0.25 },
            '&.MuiChip-clickable:hover': {
              bgcolor: hover,
              ...(picked ? { filter: 'brightness(0.95)' } : {}),
            },
            // Focus: a ring outside the chip; the fill stays as it is.
            '&.Mui-focusVisible': {
              bgcolor: base,
              outline: `2px solid ${t.palette.text.primary}`,
              outlineOffset: 2,
            },
            '& .MuiChip-deleteIcon': {
              color: 'text.secondary',
              mr: 0.75,
              '&:hover': { color: 'text.primary' },
            },
          };
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      {...rest}
    />
  );
}
