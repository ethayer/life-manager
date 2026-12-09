import { ButtonBase } from '@mui/material';
import { CheckMark } from './CheckMark';

/**
 * The task check from the designs: an outlined sage box that fills when done.
 * Its shape (square to circle) follows the person's setting.
 */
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
        '&:hover > .sage-check-mark': {
          bgcolor: checked ? 'primary.main' : 'background.default',
        },
      }}
    >
      <CheckMark state={checked ? 'on' : 'off'} size={size} />
    </ButtonBase>
  );
}
