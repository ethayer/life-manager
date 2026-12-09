import { Box } from '@mui/material';
import { CheckIcon, MinusIcon } from '@phosphor-icons/react';

/**
 * The sage check box: an outlined shape that fills when done. Its corners
 * follow the person's checkbox shape setting (theme.sage.checkRadius).
 */
export function CheckMark({
  state,
  size = 20,
  radius,
}: {
  state: 'off' | 'on' | 'some';
  size?: number;
  /** Overrides the person's setting, for previews of each shape. */
  radius?: string;
}) {
  const filled = state !== 'off';
  const Mark = state === 'some' ? MinusIcon : CheckIcon;
  return (
    <Box
      component="span"
      className="sage-check-mark"
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: (t) => radius ?? t.sage.checkRadius,
        border: 2,
        borderColor: 'primary.main',
        bgcolor: filled ? 'primary.main' : 'transparent',
        color: '#fff',
        display: 'grid',
        placeItems: 'center',
        transition: 'background-color 200ms, border-radius 200ms',
      }}
    >
      {filled && <Mark size={size * 0.55} weight="bold" />}
    </Box>
  );
}
