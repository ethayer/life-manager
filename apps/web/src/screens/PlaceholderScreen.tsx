import { Stack } from '@mui/material';
import { AffirmationCard } from '../components/AffirmationCard';
import { EmptyState } from '../components/EmptyState';
import { PageTitle } from '../components/PageTitle';
import { useKindPick } from '../lib/kindWords';

export function PlaceholderScreen({
  title,
  kindWords = false,
}: {
  title: string;
  /** An index page (Goals, Search): a kind-words card with Many places. */
  kindWords?: boolean;
}) {
  const words = useKindPick('indexPage', { seed: `index:${title}` });
  return (
    <Stack spacing={3}>
      <PageTitle>{title}</PageTitle>
      {kindWords && words && (
        <AffirmationCard n={0} iconName={words.icon}>
          {words.text}
        </AffirmationCard>
      )}
      <EmptyState>Nothing here yet. That's a peaceful start.</EmptyState>
    </Stack>
  );
}
