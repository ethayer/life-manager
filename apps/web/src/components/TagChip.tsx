import { alpha, Chip, type ChipProps } from '@mui/material';
import { XIcon } from '@phosphor-icons/react';

/**
 * A tag, always the same soft colour: tags have no colours of their own.
 * `on` fills it (a tag the task has, or a filter that's on); off, it's
 * outlined.
 */
export function TagChip({
  on = true,
  onDelete,
  deleteLabel,
  sx,
  ...rest
}: Omit<ChipProps, 'variant' | 'color'> & {
  on?: boolean;
  deleteLabel?: string;
}) {
  return (
    <Chip
      size="small"
      variant={on ? 'filled' : 'outlined'}
      onDelete={onDelete}
      deleteIcon={
        onDelete ? (
          <XIcon size={14} weight="bold" aria-label={deleteLabel} />
        ) : undefined
      }
      sx={[
        (t) => ({
          height: 30,
          borderRadius: '15px',
          px: 0.25,
          typography: 'body2',
          color: 'text.primary',
          ...(on
            ? { bgcolor: alpha(t.palette.primary.main, 0.18) }
            : {
                borderColor: alpha(t.palette.primary.main, 0.45),
                bgcolor: 'background.paper',
              }),
          '&.MuiChip-clickable:hover': {
            bgcolor: alpha(t.palette.primary.main, on ? 0.28 : 0.1),
          },
          '& .MuiChip-deleteIcon': {
            color: 'text.secondary',
            mr: 0.75,
            '&:hover': { color: 'text.primary' },
          },
        }),
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
      {...rest}
    />
  );
}
