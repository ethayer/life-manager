import { Box, Button, Stack, Typography } from '@mui/material';
import { LeafIcon } from '@phosphor-icons/react';
import { listView } from '@sage/shared';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { categoryLook } from '../lib/categoryLook';
import { useNow } from '../lib/device';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';
import { CategoryIcon } from './CategoryIcon';
import { RichTextField } from './richText/RichTextField';
import { GroupHeading, TaskGroup } from './TaskGroup';

const ASIDE_WIDTH = 400;

/** Desktop Categories: the chosen category's tasks, in a white panel. */
export function CategoryAside() {
  const [params] = useSearchParams();
  const id = params.get('category');
  const categories = useCategories();
  const tasks = useTasks();
  const now = useNow();
  const actions = useTaskActions();
  const today = actions.today();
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

  const panelSx = {
    width: ASIDE_WIDTH,
    flexShrink: 0,
    position: 'sticky',
    top: 0,
    height: '100dvh',
    overflowY: 'auto',
    bgcolor: 'background.paper',
    borderLeft: 1,
    borderColor: 'background.default',
    p: 3,
  } as const;

  if (!category) {
    return (
      <Stack
        component="aside"
        aria-label="Category tasks"
        spacing={1}
        sx={{
          ...panelSx,
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            bgcolor: 'rgba(193, 208, 189, 0.6)',
            color: categoryLook.text,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <LeafIcon size={20} weight="light" />
        </Box>
        <Typography color="text.secondary" sx={{ textWrap: 'pretty' }}>
          Choose a category to see its tasks.
        </Typography>
      </Stack>
    );
  }

  const groups = [
    { key: 'today', title: 'Today', tasks: view.today },
    { key: 'upcoming', title: 'Upcoming', tasks: view.upcoming },
    { key: 'someday', title: 'Someday', tasks: view.someday },
    { key: 'onHold', title: 'On Hold', tasks: view.onHold },
  ].filter((g) => g.tasks.length);

  return (
    <Stack
      component="aside"
      aria-label={`${category.name} tasks`}
      spacing={3}
      sx={panelSx}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <CategoryIcon
          name={category.icon}
          size={24}
          color={categoryLook.text}
        />
        <Typography variant="h3" component="h2" sx={{ flex: 1 }}>
          {category.name}
        </Typography>
        <Button component={Link} to={`/categories/${category.id}`} size="small">
          Open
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
        sx={{
          typography: 'body2',
          color: 'text.secondary',
          mt: '12px !important',
        }}
      />
      {groups.length === 0 && (
        <Typography color="text.secondary">Nothing here yet.</Typography>
      )}
      {groups.map((g) => (
        <Stack key={g.key} spacing={1}>
          <GroupHeading title={g.title} count={g.tasks.length} />
          <TaskGroup
            tasks={g.tasks}
            categories={map}
            today={today}
            showDate
            showCategory={false}
            flat
          />
        </Stack>
      ))}
    </Stack>
  );
}
