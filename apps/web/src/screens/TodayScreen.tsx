import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import { LeafIcon } from '@phosphor-icons/react';
import { EmptyState } from '../components/EmptyState';
import { PasskeyNudge } from '../components/PasskeyNudge';
import { greetingFor } from '../lib/greeting';
import { useServerEvents } from '../lib/useServerEvents';
import { sage } from '../theme/tokens';
import { desktopTypeOverrides } from '../theme';

export function TodayScreen() {
  const connection = useServerEvents();
  return (
    <Stack spacing={3}>
      <Box>
        <Typography
          variant="h1"
          sx={{ fontSize: desktopTypeOverrides.greeting }}
        >
          {greetingFor()}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {connection === 'live' ? 'Connected' : 'Connecting…'}
        </Typography>
      </Box>
      <PasskeyNudge />
      <Card sx={{ bgcolor: sage.creamTint, color: sage.ink }}>
        <CardContent sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
          <LeafIcon size={24} weight="duotone" color={sage.creamText} />
          <Typography>You don't have to do everything today.</Typography>
        </CardContent>
      </Card>
      <Typography variant="h3">Today</Typography>
      <EmptyState>Nothing here yet. That's a peaceful start.</EmptyState>
    </Stack>
  );
}
