import { Box, useMediaQuery } from '@mui/material';
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type TransitionEvent,
  useEffect,
  useLayoutEffect,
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

/** Calm and quick: a gentle ease out on the way in, a little faster out. */
const OPEN_MS = 280;
const CLOSE_MS = 220;
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';

/**
 * closed: not rendered. entering: rendered at no width, about to grow.
 * opening / closing: width is easing. open: settled and resizable.
 */
type Phase = 'closed' | 'entering' | 'opening' | 'open' | 'closing';

function readWidth(key: string) {
  const saved = Number(localStorage.getItem(key));
  return saved >= PANE_MIN && saved <= PANE_MAX ? saved : PANE_DEFAULT;
}

/**
 * A white pane that sits in the layout on the right and takes its width from
 * the page beside it (the flex sibling marked data-split-main). It slides in
 * from the right edge when opened and eases away when closed, and the page
 * eases with it. Drag its left edge to resize; the width is remembered on
 * this device. Double-click the edge to go back to the default width.
 * Keep passing the last children while it closes so they slide out too.
 */
export function ResizablePane({
  open,
  storageKey,
  label,
  children,
}: {
  open: boolean;
  storageKey: string;
  label: string;
  children: ReactNode;
}) {
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [width, setWidth] = useState(() => readWidth(storageKey));
  const [phase, setPhase] = useState<Phase>(open ? 'open' : 'closed');
  const [dragging, setDragging] = useState(false);
  const pane = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; width: number; max: number } | null>(null);

  useEffect(() => {
    localStorage.setItem(storageKey, String(width));
  }, [storageKey, width]);

  // Open and close: change phase, and let the width transition carry it.
  useEffect(() => {
    if (reduceMotion) {
      setPhase(open ? 'open' : 'closed');
      return;
    }
    setPhase((p) => {
      if (open) {
        if (p === 'closed') return 'entering';
        return p === 'closing' ? 'opening' : p;
      }
      return p === 'closed' ? p : 'closing';
    });
  }, [open, reduceMotion]);

  // Lay it out at zero width first, then grow, so the browser has a
  // starting point to ease from.
  useLayoutEffect(() => {
    if (phase !== 'entering') return;
    void pane.current?.offsetWidth;
    setPhase('opening');
  }, [phase]);

  // In case a transition end is missed (tab hidden, interrupted), settle anyway.
  useEffect(() => {
    if (phase !== 'opening' && phase !== 'closing') return;
    const opening = phase === 'opening';
    const timer = setTimeout(
      () => setPhase(opening ? 'open' : 'closed'),
      (opening ? OPEN_MS : CLOSE_MS) + 100,
    );
    return () => clearTimeout(timer);
  }, [phase]);

  const onTransitionEnd = (e: TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.propertyName !== 'width') return;
    setPhase((p) =>
      p === 'opening' ? 'open' : p === 'closing' ? 'closed' : p,
    );
  };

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

  if (phase === 'closed') return null;
  const settled = phase === 'open';
  const shut = phase === 'entering' || phase === 'closing';
  const easing = (prop: string) =>
    phase === 'opening'
      ? `${prop} ${OPEN_MS}ms ${EASE}`
      : phase === 'closing'
        ? `${prop} ${CLOSE_MS}ms ${EASE}`
        : 'none';

  return (
    <Box
      ref={pane}
      component="aside"
      aria-label={label}
      aria-hidden={phase === 'closing' || undefined}
      onTransitionEnd={onTransitionEnd}
      sx={{
        position: 'sticky',
        top: 0,
        height: '100dvh',
        width: shut ? 0 : width,
        // Shrinks with the window when it has to, but once settled never
        // below the minimum (a minimum would make it jump while it grows).
        flexShrink: 1,
        minWidth: settled ? PANE_MIN : 0,
        overflow: settled ? 'visible' : 'hidden',
        bgcolor: 'background.paper',
        borderLeft: shut ? 0 : 1,
        borderColor: 'background.default',
        // Width eases on open and close only, never while dragging.
        transition: easing('width'),
        // No text selection or stray hover effects while dragging.
        ...(dragging && {
          userSelect: 'none',
          '& *': { cursor: 'col-resize' },
        }),
      }}
    >
      {settled && (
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
      )}
      {/* Full width once settled. While easing, the content keeps its width
          and is pinned to the right edge, so it slides rather than squashes,
          fading a little as it goes. */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: settled ? '100%' : width,
          display: 'flex',
          flexDirection: 'column',
          opacity: shut ? 0.4 : 1,
          transition: easing('opacity'),
        }}
      >
        <Box sx={{ flex: 1, minHeight: 0 }}>{children}</Box>
      </Box>
    </Box>
  );
}
