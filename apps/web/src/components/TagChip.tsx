import { alpha, Box, Chip, type ChipProps } from '@mui/material';
import { CheckIcon, XIcon } from '@phosphor-icons/react';

/** Room the check mark takes when a filter chip is picked. */
const CHECK = 18;
/** The label's own side padding (MUI's small chip). */
const PAD = 8;
const EASE = '180ms ease';

/**
 * A tag, always the same colour: tags have no colours of their own.
 *
 * - `on` (default): a tag a task has, softly filled.
 * - `on={false}`: outlined, as in the tag cloud.
 * - `selected` (a filter): makes it a toggle. Picked, it's solid sage with
 *   a check mark, so it can't be mistaken for one that isn't. Picked or
 *   not, the chip keeps the same height and width (unpicked, the check's
 *   room is split either side of the name), so a tap never moves the row.
 *   The change fades and slides gently.
 *
 * Keyboard focus shows as a ring around the chip and never changes its
 * fill, so a focused chip doesn't look picked.
 */
export function TagChip({
  on = true,
  selected,
  label,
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
      variant="filled"
      aria-pressed={toggle ? picked : undefined}
      label={
        toggle ? (
          <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center' }}>
            <Box
              component="span"
              aria-hidden
              sx={{
                display: 'inline-flex',
                overflow: 'hidden',
                flexShrink: 0,
                width: picked ? CHECK : 0,
                opacity: picked ? 1 : 0,
                transition: `width ${EASE}, opacity ${EASE}`,
              }}
            >
              <CheckIcon size={14} weight="bold" />
            </Box>
            {label}
          </Box>
        ) : (
          label
        )
      }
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
            boxSizing: 'border-box',
            height: 30,
            borderRadius: '15px',
            px: 0.25,
            typography: 'body2',
            // One weight picked or not, so the name never changes width.
            fontWeight: toggle ? 500 : 400,
            color: picked ? t.palette.primary.contrastText : 'text.primary',
            bgcolor: base,
            border: 1,
            borderColor: picked
              ? t.palette.primary.main
              : filled
                ? 'transparent'
                : alpha(t.palette.primary.main, 0.45),
            transition: `background-color ${EASE}, color ${EASE}, border-color ${EASE}`,
            ...(toggle && {
              '& .MuiChip-label': {
                pl: `${picked ? PAD : PAD + CHECK / 2}px`,
                pr: `${picked ? PAD : PAD + CHECK / 2}px`,
                transition: `padding ${EASE}`,
              },
            }),
            '@media (prefers-reduced-motion: reduce)': {
              transition: 'none',
              '& .MuiChip-label, & .MuiChip-label > span > span': {
                transition: 'none',
              },
            },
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
