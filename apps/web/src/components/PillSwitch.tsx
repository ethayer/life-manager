import { ToggleButton, ToggleButtonGroup } from '@mui/material';

export interface PillOption<T extends string> {
  value: T;
  label: string;
}

/** A few calm segments in a rounded pill, one of them chosen. */
export function PillSwitch<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: readonly PillOption<T>[];
  onChange: (next: T) => void;
  /** What the choice is about, for screen readers. */
  label: string;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      value={value}
      onChange={(_, next: T | null) => next && onChange(next)}
      aria-label={label}
      sx={{
        bgcolor: 'background.paper',
        p: 0.5,
        gap: 0.5,
        borderRadius: '999px',
        boxShadow: '0 8px 32px rgba(31, 42, 31, 0.06)',
        '& .MuiToggleButtonGroup-grouped': {
          border: 0,
          borderRadius: '999px !important',
          m: 0,
          py: 0.75,
          textTransform: 'none',
          fontSize: '0.875rem',
          fontWeight: 500,
          color: 'text.secondary',
          transition: 'background-color 200ms, color 200ms',
          '&:hover': { bgcolor: 'background.default', color: 'text.primary' },
          '&.Mui-selected, &.Mui-selected:hover': {
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
          },
        },
      }}
    >
      {options.map((o) => (
        <ToggleButton key={o.value} value={o.value}>
          {o.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
