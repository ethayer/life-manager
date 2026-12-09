import { Box } from '@mui/material';
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

/** Narrowest the pane can get, and widest it can be dragged. */
export const PANE_MIN = 320;
export const PANE_MAX = 720;
export const PANE_DEFAULT = 400;
/** Room the page keeps when it sets no min-width of its own. */
const MAIN_MIN = 360;
const STEP = 16;

function readWidth(key: string) {
  const saved = Number(localStorage.getItem(key));
  return saved >= PANE_MIN && saved <= PANE_MAX ? saved : PANE_DEFAULT;
}

/**
 * A white pane that sits in the layout on the right and takes its width from
 * the page beside it (the flex sibling marked data-split-main). Drag its left edge to
 * resize; the width is remembered on this device. Double-click the edge to
 * go back to the default width.
 */
export function ResizablePane({
  storageKey,
  label,
  children,
}: {
  storageKey: string;
  label: string;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(() => readWidth(storageKey));
  const [dragging, setDragging] = useState(false);
  const pane = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; width: number; max: number } | null>(null);

  useEffect(() => {
    localStorage.setItem(storageKey, String(width));
  }, [storageKey, width]);

  /** The widest the pane can be now without squeezing the page too far. */
  const maxNow = () => {
    const el = pane.current;
    const main = el?.parentElement?.querySelector<HTMLElement>(
      ':scope > [data-split-main]',
    );
    if (!el || !main) return PANE_MAX;
    const keep = parseFloat(getComputedStyle(main).minWidth) || MAIN_MIN;
    const room = el.offsetWidth + main.offsetWidth - keep;
    return Math.max(PANE_MIN, Math.min(PANE_MAX, room));
  };
  const clamp = (w: number, max = maxNow()) =>
    Math.round(Math.max(PANE_MIN, Math.min(max, w)));

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      x: e.clientX,
      width: pane.current?.offsetWidth ?? width,
      max: maxNow(),
    };
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // The handle is on the left, so dragging left makes the pane wider.
    setWidth(clamp(d.width + d.x - e.clientX, d.max));
  };
  const endDrag = () => {
    drag.current = null;
    setDragging(false);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? STEP * 4 : STEP;
    const next =
      e.key === 'ArrowLeft'
        ? width + step
        : e.key === 'ArrowRight'
          ? width - step
          : e.key === 'Home'
            ? PANE_MIN
            : e.key === 'End'
              ? PANE_MAX
              : null;
    if (next === null) return;
    e.preventDefault();
    setWidth(clamp(next));
  };

  return (
    <Box
      ref={pane}
      component="aside"
      aria-label={label}
      sx={{
        position: 'sticky',
        top: 0,
        height: '100dvh',
        // Shrinks with the window when it has to, but never below the minimum.
        width,
        flexShrink: 1,
        minWidth: PANE_MIN,
        bgcolor: 'background.paper',
        borderLeft: 1,
        borderColor: 'background.default',
        display: 'flex',
        flexDirection: 'column',
        // No text selection or stray hover effects while dragging.
        ...(dragging && { userSelect: 'none', '& *': { cursor: 'col-resize' } }),
      }}
    >
      <Box
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize panel"
        aria-valuemin={PANE_MIN}
        aria-valuemax={PANE_MAX}
        aria-valuenow={width}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onDoubleClick={() => setWidth(clamp(PANE_DEFAULT))}
        onKeyDown={onKeyDown}
        sx={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: -6,
          width: 12,
          zIndex: 2,
          cursor: 'col-resize',
          touchAction: 'none',
          outline: 'none',
          // A soft sage line that shows on hover, focus and drag.
          '&::after': {
            content: '""',
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 5,
            width: 2,
            borderRadius: 1,
            bgcolor: 'primary.main',
            opacity: dragging ? 0.6 : 0,
            transition: 'opacity 150ms',
          },
          '&:hover::after, &:focus-visible::after': { opacity: 0.6 },
        }}
      />
      <Box sx={{ flex: 1, minHeight: 0 }}>{children}</Box>
    </Box>
  );
}
