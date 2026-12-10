import { Box, Button, Typography } from '@mui/material';
import { EyeIcon } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { READ_ONLY_EVENT } from '../lib/api';
import { useSession, useUser } from '../lib/session';
import { sage } from '../theme/tokens';

const NUDGE_MS = 4000;

/**
 * Stays at the top while an admin views the app as someone: whose view
 * this is, that it's read-only, and the way back. Ends itself on time.
 */
export function ViewingBanner() {
  const user = useUser();
  const { stopViewing } = useSession();
  const [nudge, setNudge] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const until = user.viewedBy?.until;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      setNudge(true);
      clearTimeout(timer);
      timer = setTimeout(() => setNudge(false), NUDGE_MS);
    };
    window.addEventListener(READ_ONLY_EVENT, show);
    return () => {
      window.removeEventListener(READ_ONLY_EVENT, show);
      clearTimeout(timer);
    };
  }, []);

  // The server ends it at `until`; leave at the same moment.
  useEffect(() => {
    if (!until) return;
    const ms = Math.max(0, new Date(until).getTime() - Date.now());
    const timer = setTimeout(
      () => void stopViewing().catch(() => undefined),
      ms,
    );
    return () => clearTimeout(timer);
  }, [until, stopViewing]);

  if (!user.viewedBy) return null;

  const exit = async () => {
    setLeaving(true);
    try {
      await stopViewing();
    } catch {
      setLeaving(false);
    }
  };

  return (
    <Box
      role="status"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: (t) => t.zIndex.appBar,
        bgcolor: sage.creamTint,
        color: sage.creamText,
        px: 2,
        py: 0.75,
        display: 'flex',
        gap: 1.5,
        alignItems: 'center',
        borderBottom: '1px solid',
        borderColor: sage.cream,
      }}
    >
      <EyeIcon size={20} weight="duotone" />
      <Typography variant="body2" sx={{ flex: 1, minWidth: 0 }}>
        {nudge ? (
          <>Changes are off while you’re viewing as {user.displayName}.</>
        ) : (
          <>
            Viewing as <strong>{user.displayName}</strong> · read-only
          </>
        )}
      </Typography>
      <Button
        size="small"
        variant="outlined"
        color="inherit"
        disabled={leaving}
        onClick={() => void exit()}
        sx={{ flexShrink: 0, borderRadius: '12px' }}
      >
        Exit
      </Button>
    </Box>
  );
}
