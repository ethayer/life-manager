import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import { ArrowLeftIcon, PlusIcon } from '@phosphor-icons/react';
import { Link, useParams } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  CategoryTaskGroups,
  NothingHere,
} from '../components/CategoryTaskGroups';
import { RichTextField } from '../components/richText/RichTextField';
import { categoryLook } from '../lib/categoryLook';
import { useQuickAdd } from '../lib/quickAdd';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';
import { desktopTypeOverrides } from '../theme';

/** One category: Today, Upcoming, Someday, and On Hold at the bottom. */
export function CategoryScreen() {
  const { id } = useParams();
  const categories = useCategories();
  const tasks = useTasks();
  const actions = useTaskActions();
  const today = actions.today();
  const quickAdd = useQuickAdd();
  const category = categories?.find((c) => c.id === id);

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
            <CategoryIcon
              name={category.icon}
              weight={category.iconWeight}
              size={28}
              color={look.text}
            />
          </Box>
          <Typography
            variant="h1"
            sx={{ fontSize: desktopTypeOverrides.greeting, flex: 1 }}
          >
            {category.name}
          </Typography>
          <Button
            variant="contained"
            startIcon={<PlusIcon size={18} />}
            onClick={() => quickAdd({ categoryId: category.id, someday: true })}
          >
            Add
          </Button>
        </Stack>
        <RichTextField
          key={category.id}
          value={category.description}
          onSave={(description) =>
            actions.updateCategory(category.id, { description })
          }
          placeholder="Add a description"
          label={`${category.name} description`}
          sx={{ typography: 'body1', color: 'text.secondary' }}
          minLines={2}
          simple
        />
        <RichTextField
          key={`${category.id}-notes`}
          value={category.notes ?? null}
          onSave={(notes) => actions.updateCategory(category.id, { notes })}
          placeholder="Add notes"
          label={`${category.name} notes`}
          sx={{ typography: 'body2' }}
          minLines={3}
        />
      </Stack>

      <CategoryTaskGroups
        categoryId={category.id}
        tasks={tasks}
        today={today}
        empty={
          <NothingHere>
            Nothing here yet. Add something when it comes to mind.
          </NothingHere>
        }
      />
    </Stack>
  );
}
