import {
  Box,
  Button,
  Card,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import {
  ArrowLeftIcon,
  PencilSimpleIcon,
  PlusIcon,
} from '@phosphor-icons/react';
import { Link, useParams } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  CategoryTaskGroups,
  NothingHere,
} from '../components/CategoryTaskGroups';
import { CategoryDialog } from '../components/CategoryDialog';
import { RichTextView } from '../components/richText/RichTextView';
import { categoryLook } from '../lib/categoryLook';
import { useQuickAdd } from '../lib/quickAdd';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';
import { PageTitle } from '../components/PageTitle';
import { AffirmationCard } from '../components/AffirmationCard';
import { useKindPick, useKindWords } from '../lib/kindWords';

/**
 * One category: its description and notes to read (Edit changes them),
 * then Today, Upcoming, Someday, and On Hold at the bottom.
 */
export function CategoryScreen() {
  const { id } = useParams();
  const categories = useCategories();
  const tasks = useTasks();
  const actions = useTaskActions();
  const today = actions.today();
  const quickAdd = useQuickAdd();
  const category = categories?.find((c) => c.id === id);
  const [editing, setEditing] = useState(false);
  // One kind line a page: the header's, or else the empty list's.
  const header = useKindPick('categoryHeader', { categoryId: id ?? null });
  const empty = useKindWords('emptyList', { categoryId: id ?? null });
  const emptyLine = header ? null : empty;

  if (!categories || !tasks) return null;
  if (!category)
    return (
      <Stack spacing={2}>
        <Typography variant="h2">This category isn’t here</Typography>
        <Button
          component={Link}
          to="/categories"
          sx={{ alignSelf: 'flex-start' }}
        >
          Back to Categories
        </Button>
      </Stack>
    );
  const look = categoryLook;

  return (
    <Stack spacing={4}>
      <Stack spacing={2}>
        <IconButton
          component={Link}
          to="/categories"
          aria-label="Back to Categories"
          sx={{ alignSelf: 'flex-start', ml: -1 }}
        >
          <ArrowLeftIcon size={22} />
        </IconButton>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 3,
              bgcolor: look.tint,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <CategoryIcon name={category.icon} size={28} color={look.text} />
          </Box>
          <PageTitle mark={false} sx={{ flex: 1 }}>
            {category.name}
          </PageTitle>
          <Button
            variant="outlined"
            startIcon={<PencilSimpleIcon size={18} />}
            onClick={() => setEditing(true)}
          >
            Edit
          </Button>
          <Button
            variant="contained"
            startIcon={<PlusIcon size={18} />}
            onClick={() => quickAdd({ categoryId: category.id, someday: true })}
          >
            Add
          </Button>
        </Stack>
        {header && (
          <AffirmationCard n={0} iconName={header.icon}>
            {header.text}
          </AffirmationCard>
        )}
        <RichTextView
          value={category.description}
          sx={{ typography: 'body1', color: 'text.secondary' }}
        />
        {category.notes && (
          <Card component="section" aria-label="Notes" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" component="h2" sx={{ mb: 1 }}>
              Notes
            </Typography>
            <RichTextView value={category.notes} sx={{ typography: 'body2' }} />
          </Card>
        )}
      </Stack>
      {editing && (
        <CategoryDialog
          category={category}
          onClose={() => setEditing(false)}
          onSave={(draft) => void actions.updateCategory(category.id, draft)}
        />
      )}

      <CategoryTaskGroups
        categoryId={category.id}
        tasks={tasks}
        today={today}
        empty={
          <NothingHere>
            {emptyLine ??
              'Nothing here yet. Add something when it comes to mind.'}
          </NothingHere>
        }
      />
    </Stack>
  );
}
