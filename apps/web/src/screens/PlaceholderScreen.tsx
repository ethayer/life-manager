import { Stack } from '@mui/material';
import { EmptyState } from '../components/EmptyState';
import { PageTitle } from '../components/PageTitle';

export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <Stack spacing={3}>
      <PageTitle>{title}</PageTitle>
      <EmptyState>Nothing here yet. That's a peaceful start.</EmptyState>
    </Stack>
  );
}
