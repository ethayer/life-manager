import {
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useEffect, useRef, useState } from 'react';
import { sage } from '../theme/tokens';

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DURATION = 600;

/** Counts smoothly from the last value to the new one. */
function useTweened(value: number, reduceMotion: boolean) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduceMotion || from.current === value) {
      from.current = value;
      setShown(value);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(a + (value - a) * eased);
      setShown(v);
      from.current = v;
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduceMotion]);
  return shown;
}

/**
 * "3 of 9 done" with a three-part bar: done, High priority still to do,
 * and the rest. Widths and the count glide when a task is checked off.
 */
export function DayProgress({
  done,
  high,
  rest,
}: {
  done: number;
  high: number;
  rest: number;
}) {
  const theme = useTheme();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const total = done + high + rest;
  const shownDone = useTweened(done, reduceMotion);
  const shownTotal = useTweened(total, reduceMotion);
  const left = high + rest;

  const doneColor = theme.palette.primary.main;
  const highColor = theme.palette.warning.main;
  // Shoreline's primary is already blue, so "the rest" turns soft sage there.
  const restColor =
    theme.palette.primary.main === sage.blue ? sage.primaryTint : sage.blue;

  const pct = (n: number) => (total ? (n / total) * 100 : 0);
  const transition = reduceMotion
    ? 'none'
    : `flex-basis ${DURATION}ms ${EASE}, margin ${DURATION}ms ${EASE}`;
  const segments = [
    { key: 'done', n: done, color: doneColor },
    { key: 'high', n: high, color: highColor },
    { key: 'rest', n: rest, color: restColor },
  ];

  return (
    <Card>
      <CardContent sx={{ '&&': { p: 2.5 } }}>
        <Stack
          direction="row"
          sx={{
            justifyContent: 'space-between',
            alignItems: 'baseline',
            mb: 1.5,
          }}
        >
          <Typography aria-live="polite">
            {shownDone} of {shownTotal} done
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {left ? `${left} left today` : 'All done'}
          </Typography>
        </Stack>
        <Box
          role="img"
          aria-label={`${done} done, ${high} high priority, ${rest} more`}
          sx={{
            display: 'flex',
            height: 10,
            borderRadius: '5px',
            overflow: 'hidden',
            bgcolor: 'background.default',
          }}
        >
          {segments.map((s, i) => (
            <Box
              key={s.key}
              sx={{
                flex: `0 0 ${pct(s.n)}%`,
                bgcolor: s.color,
                // A hairline gap between parts, gone when a part is empty.
                ml:
                  i > 0 && s.n > 0 && segments.slice(0, i).some((x) => x.n > 0)
                    ? '2px'
                    : 0,
                transition,
              }}
            />
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}
