import { Box, Typography } from '@mui/material';
import { CloudSlashIcon } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { sage } from '../theme/tokens';

/** A calm note while offline, per the brief. */
export function OfflineBanner() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  if (online) return null;
  return (
    <Box
      role="status"
      sx={{
        bgcolor: sage.blueTint,
        color: sage.blueText,
        px: 2,
        py: 1,
        display: 'flex',
        gap: 1,
        alignItems: 'center',
      }}
    >
      <CloudSlashIcon size={18} weight="light" />
      <Typography variant="body2">
        You're offline. Changes will sync when you're back.
      </Typography>
    </Box>
  );
}
