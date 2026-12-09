import { ToggleButton, ToggleButtonGroup } from '@mui/material';
import { TodayGrouping } from '@sage/shared';

const OPTIONS: { value: TodayGrouping; label: string }[] = [
  { value: TodayGrouping.MyDay, label: 'My day' },
  { value: TodayGrouping.Priority, label: 'Priority' },
  { value: TodayGrouping.Category, label: 'Category' },
];

/** My day, Priority or Category: three calm segments under the progress bar. */
export function TodayGroupingSwitch({
  value,
  onChange,
}: {
  value: TodayGrouping;
  onChange: (next: TodayGrouping) => void;
}) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      value={value}
      onChange={(_, next: TodayGrouping | null) => next && onChange(next)}
      aria-label="Group today's tasks by"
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
      {OPTIONS.map((o) => (
        <ToggleButton key={o.value} value={o.value}>
          {o.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
