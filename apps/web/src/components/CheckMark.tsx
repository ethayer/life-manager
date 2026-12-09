import { Box, useTheme } from '@mui/material';
import {
  CheckFatIcon,
  CheckIcon,
  CircleIcon,
  LeafIcon,
  MinusIcon,
} from '@phosphor-icons/react';
import type { CheckStyle } from '@sage/shared';

/** The mark drawn inside a checked box, for each check style. */
export function CheckGlyph({
  style,
  size,
}: {
  style: CheckStyle;
  size: number;
}) {
  switch (style) {
    case 'soft':
      return <CheckFatIcon size={size * 0.6} weight="fill" />;
    case 'dot':
      return <CircleIcon size={size * 0.4} weight="fill" />;
    case 'leaf':
      return <LeafIcon size={size * 0.62} weight="fill" />;
    default:
      return <CheckIcon size={size * 0.55} weight="bold" />;
  }
}

/**
 * The sage check box: an outlined shape that fills when done. Its corners and
 * mark follow the person's settings (theme.sage); previews can override both.
 */
export function CheckMark({
  state,
  size = 20,
  radius,
  checkStyle,
}: {
  state: 'off' | 'on' | 'some';
  size?: number;
  /** Overrides the person's setting, for previews. */
  radius?: string;
  /** Overrides the person's setting, for previews. */
  checkStyle?: CheckStyle;
}) {
  const theme = useTheme();
  const filled = state !== 'off';
  return (
    <Box
      component="span"
      className="sage-check-mark"
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: radius ?? theme.sage.checkRadius,
        border: 2,
        borderColor: 'primary.main',
        bgcolor: filled ? 'primary.main' : 'transparent',
        color: '#fff',
        display: 'grid',
        placeItems: 'center',
        transition: 'background-color 200ms, border-radius 200ms',
      }}
    >
      {state === 'some' && <MinusIcon size={size * 0.55} weight="bold" />}
      {state === 'on' && (
        <CheckGlyph style={checkStyle ?? theme.sage.checkStyle} size={size} />
      )}
    </Box>
  );
}
