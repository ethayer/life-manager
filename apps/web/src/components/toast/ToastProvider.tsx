import { Box, ButtonBase, keyframes } from '@mui/material';
import { CheckCircleIcon } from '@phosphor-icons/react';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { RAIL_WIDTH, SIDEBAR_WIDTH } from '../AppShell';
import { type ToastApi, ToastContext, type ToastOptions } from './toast';

const LEAVE_MS = 450;
const DEFAULT_MS = 5000;

const rise = keyframes`
  from { opacity: 0; transform: translateY(32px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;
const settle = keyframes`
  from { opacity: 1; transform: translateY(0); }
  to { opacity: 0; transform: translateY(6px); }
`;
const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const fadeOut = keyframes`from { opacity: 1; } to { opacity: 0; }`;

/**
 * Shows the app's toasts: one at a time, centered over the page (beside
 * the rail or sidebar; above the bottom bar and the add button on a
 * phone). Each rises gently from the bottom and fades away when its time
 * is up; pointing at it or focusing it holds it there. A new toast
 * replaces the one showing. Use it anywhere with useToast().
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(
    null,
  );
  const [leaving, setLeaving] = useState(false);
  const [held, setHeld] = useState(false);
  const nextId = useRef(1);
  const showing = useRef(0);

  const api = useMemo<ToastApi>(() => {
    const show = (t: ToastOptions) => {
      const id = nextId.current++;
      showing.current = id;
      setLeaving(false);
      setHeld(false);
      setToast({ ...t, id });
      return () => {
        if (showing.current === id) setLeaving(true);
      };
    };
    return Object.assign(show, {
      dismiss: () => setLeaving(true),
    });
  }, []);
  const dismiss = useCallback(() => setLeaving(true), []);

  // Count down while it's showing and not held.
  useEffect(() => {
    if (!toast || leaving || held || toast.duration === Infinity) return;
    const t = setTimeout(dismiss, toast.duration ?? DEFAULT_MS);
    return () => clearTimeout(t);
  }, [toast, leaving, held, dismiss]);

  // Once faded, take it away.
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => {
      setToast(null);
      setLeaving(false);
      setHeld(false);
    }, LEAVE_MS);
    return () => clearTimeout(t);
  }, [leaving]);

  const icon =
    toast?.icon === undefined ? (
      <CheckCircleIcon size={20} weight="fill" />
    ) : (
      toast.icon
    );

  return (
    <ToastContext value={api}>
      {children}
      <Box
        aria-live="polite"
        sx={{
          position: 'fixed',
          zIndex: (t) => t.zIndex.snackbar,
          left: { xs: 0, sm: RAIL_WIDTH, lg: SIDEBAR_WIDTH },
          right: 0,
          bottom: {
            xs: 'calc(152px + env(safe-area-inset-bottom))',
            sm: 'calc(24px + env(safe-area-inset-bottom))',
          },
          display: 'flex',
          justifyContent: 'center',
          px: 2,
          pointerEvents: 'none',
        }}
      >
        {toast && (
          <Box
            key={toast.id}
            role="status"
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            sx={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              maxWidth: 480,
              minWidth: { sm: 320 },
              pl: 2,
              pr: toast.action ? 1 : 2.5,
              py: 1.25,
              borderRadius: '16px',
              bgcolor: 'text.primary',
              color: 'background.paper',
              boxShadow:
                '0 2px 6px rgba(31, 42, 31, 0.12), 0 12px 32px rgba(31, 42, 31, 0.18)',
              typography: 'body2',
              animation: leaving
                ? `${settle} ${LEAVE_MS}ms ease-in forwards`
                : `${rise} 420ms cubic-bezier(0.2, 0.9, 0.25, 1) both`,
              '@media (prefers-reduced-motion: reduce)': {
                animation: leaving
                  ? `${fadeOut} ${LEAVE_MS}ms ease forwards`
                  : `${fadeIn} 300ms ease both`,
              },
            }}
          >
            {icon && (
              <Box
                aria-hidden
                sx={{ display: 'flex', flexShrink: 0, opacity: 0.85 }}
              >
                {icon}
              </Box>
            )}
            <Box sx={{ flex: 1, minWidth: 0, lineHeight: 1.4 }}>
              {toast.message}
            </Box>
            {toast.action && (
              <ButtonBase
                onClick={() => {
                  toast.action!.onClick();
                  dismiss();
                }}
                sx={{
                  flexShrink: 0,
                  px: 1.5,
                  py: 0.75,
                  borderRadius: '10px',
                  typography: 'body2',
                  fontWeight: 600,
                  // Light on the dark toast by day, dark on the light one
                  // in the evening.
                  color: (t) =>
                    t.palette.mode === 'dark'
                      ? t.palette.primary.dark
                      : t.palette.primary.light,
                  '&:hover, &:focus-visible': {
                    bgcolor: (t) =>
                      t.palette.mode === 'dark'
                        ? 'rgba(0, 0, 0, 0.08)'
                        : 'rgba(255, 255, 255, 0.1)',
                  },
                }}
              >
                {toast.action.label}
              </ButtonBase>
            )}
          </Box>
        )}
      </Box>
    </ToastContext>
  );
}
