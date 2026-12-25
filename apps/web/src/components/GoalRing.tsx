import { Box, useMediaQuery } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

/**
 * A goal's progress as a soft ring: how many of its one-off tasks are
 * done. Never a score, so no percent; the words beside it say "3 of 5".
 */
export function GoalRing({
  done,
  total,
  size = 44,
}: {
  done: number;
  total: number;
  size?: number;
}) {
  const theme = useTheme();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const stroke = Math.max(4, Math.round(size / 9));
  const r = (size - stroke) / 2;
  const length = 2 * Math.PI * r;
  const part = total ? done / total : 0;
  const color = theme.palette.primary.main;
  return (
    <Box
      component="svg"
      viewBox={`0 0 ${size} ${size}`}
      aria-hidden
      sx={{ width: size, height: size, flexShrink: 0, display: 'block' }}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={alpha(color, 0.18)}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - part)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{
          // A ring with nothing done shows no dot from the round cap.
          opacity: part > 0 ? 1 : 0,
          transition: reduceMotion
            ? 'none'
            : 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </Box>
  );
}

/** "3 of 5 done", or a kind word when nothing is counted yet. */
export function progressWords(done: number, total: number) {
  if (!total) return 'No tasks yet';
  if (done === total) return `All ${total} done`;
  return `${done} of ${total} done`;
}
