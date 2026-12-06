import { Stack, Typography } from '@mui/material';
import { EmptyState } from '../components/EmptyState';
import { desktopTypeOverrides } from '../theme/theme';

export function PlaceholderPage({ title }: { title: string }) {
  return (
    <Stack spacing={3}>
      <Typography variant="h2" sx={{ fontSize: desktopTypeOverrides.pageTitle }}>
        {title}
      </Typography>
      <EmptyState>Nothing here yet. That's a peaceful start.</EmptyState>
    </Stack>
  );
}
