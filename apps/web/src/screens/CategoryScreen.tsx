import { Box, Button, IconButton, Stack, Typography } from '@mui/material';
import { ArrowLeftIcon, PlusIcon } from '@phosphor-icons/react';
import { listView } from '@sage/shared';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon';
import { GroupHeading, TaskGroup } from '../components/TaskGroup';
import { RichTextField } from '../components/richText/RichTextField';
import { categoryLook } from '../lib/categoryLook';
import { useNow } from '../lib/device';
import { useQuickAdd } from '../lib/quickAdd';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';
import { desktopTypeOverrides } from '../theme';

/** One category: Today, Upcoming, Someday, and On Hold at the bottom. */
export function CategoryScreen() {
  const { id } = useParams();
  const categories = useCategories();
  const tasks = useTasks();
  const now = useNow();
  const actions = useTaskActions();
  const today = actions.today();
  const quickAdd = useQuickAdd();
  const category = categories?.find((c) => c.id === id);
  const map = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c])),
    [categories],
  );
  const view = useMemo(
    () =>
      listView(
        (tasks ?? []).filter((t) => t.categoryId === id),
        today,
        now,
      ),
    [tasks, id, today, now],
  );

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
  const groups = [
    { key: 'today', title: 'Today', tasks: view.today, showDate: true },
    {
      key: 'upcoming',
      title: 'Upcoming',
      tasks: view.upcoming,
      showDate: true,
    },
    { key: 'someday', title: 'Someday', tasks: view.someday, showDate: false },
    { key: 'onHold', title: 'On Hold', tasks: view.onHold, showDate: false },
  ].filter((g) => g.tasks.length);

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
        />
      </Stack>

      {groups.length === 0 && (
        <Typography color="text.secondary">
          Nothing here yet. Add something when it comes to mind.
        </Typography>
      )}
      {groups.map((g) => (
        <Stack key={g.key} spacing={1.5}>
          <GroupHeading title={g.title} count={g.tasks.length} />
          <TaskGroup
            tasks={g.tasks}
            categories={map}
            today={today}
            showDate={g.showDate}
            showCategory={false}
          />
        </Stack>
      ))}
    </Stack>
  );
}
