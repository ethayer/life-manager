import { Box, Typography } from '@mui/material';
import type { IsoDate } from '@sage/shared';
import { useRef } from 'react';
import { dueLabel } from '../lib/dueLabel';
import { sage } from '../theme/tokens';

/**
 * A task's due date that changes right where it's shown: the words sit on
 * top of the phone's own date picker, which a tap opens.
 */
export function InlineDate({
  value,
  today,
  title,
  onChange,
}: {
  value: IsoDate | null;
  today: IsoDate;
  /** The task's title, for the label read out. */
  title: string;
  onChange: (date: IsoDate | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Box
      sx={{
        position: 'relative',
        minWidth: 72,
        minHeight: 32,
        px: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
        borderRadius: 1,
        '&:hover': { bgcolor: 'action.hover' },
        '&:focus-within': { bgcolor: 'action.hover' },
      }}
    >
      <Typography
        variant="body2"
        aria-hidden
        sx={{
          whiteSpace: 'nowrap',
          color: !value
            ? sage.primaryText
            : value <= today
              ? sage.primaryText
              : 'text.secondary',
        }}
      >
        {value ? dueLabel(value, today) : 'Add date'}
      </Typography>
      <Box
        component="input"
        ref={input}
        type="date"
        value={value ?? ''}
        aria-label={`Due date for ${title}`}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          onChange(e.target.value || null)
        }
        onClick={() => {
          // Desktop browsers open their picker only from the icon.
          try {
            input.current?.showPicker();
          } catch {
            /* Already open, or not offered: the tap still focuses it. */
          }
        }}
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          opacity: 0,
          cursor: 'pointer',
          border: 0,
          p: 0,
          m: 0,
          // iOS zooms into inputs under 16px.
          fontSize: 16,
        }}
      />
    </Box>
  );
}
