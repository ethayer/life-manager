import { Box, ButtonBase } from '@mui/material';
import { CheckIcon } from '@phosphor-icons/react';

/** The round sage check from the designs: an outlined ring that fills when done. */
export function RoundCheck({
  checked,
  onChange,
  label,
  size = 24,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  size?: number;
}) {
  return (
    <ButtonBase
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      sx={{
        width: size + 16,
        height: size + 16,
        borderRadius: '50%',
        flexShrink: 0,
        '&:hover > span': {
          bgcolor: checked ? 'primary.main' : 'background.default',
        },
      }}
    >
      <Box
        component="span"
        sx={{
          width: size,
          height: size,
          borderRadius: '50%',
          border: 2,
          borderColor: 'primary.main',
          bgcolor: checked ? 'primary.main' : 'transparent',
          color: '#fff',
          display: 'grid',
          placeItems: 'center',
          transition: 'background-color 200ms',
        }}
      >
        {checked && <CheckIcon size={size * 0.55} weight="bold" />}
      </Box>
    </ButtonBase>
  );
}
