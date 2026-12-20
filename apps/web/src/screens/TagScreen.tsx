import { Button, IconButton, Stack, Typography } from '@mui/material';
import { ArrowLeftIcon, TagIcon } from '@phosphor-icons/react';
import { listView } from '@sage/shared';
import { useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon';
import { NothingHere } from '../components/CategoryTaskGroups';
import { PageTitle } from '../components/PageTitle';
import { GroupHeading, TaskGroup } from '../components/TaskGroup';
import { useNow } from '../lib/device';
import { tagIdsOf, useTags } from '../lib/tags';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';

/**
 * One tag: every open task that has it, across all categories, grouped by
 * category in the Categories order. Within a category: Today, Upcoming,
 * Someday, then On Hold, as on the category page.
 */
export function TagScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const tags = useTags();
  const categories = useCategories();
  const tasks = useTasks();
  const actions = useTaskActions();
  const today = actions.today();
  const now = useNow();
  const tag = tags?.find((t) => t.id === id);

  const groups = useMemo(() => {
    if (!categories || !tasks || !id) return [];
    const tagged = tasks.filter((t) => tagIdsOf(t).includes(id));
    return categories
      .map((c) => {
        const v = listView(
          tagged.filter((t) => t.categoryId === c.id),
          today,
          now,
        );
        return {
          category: c,
          tasks: [...v.today, ...v.upcoming, ...v.someday, ...v.onHold],
        };
      })
      .filter((g) => g.tasks.length);
  }, [categories, tasks, id, today, now]);

  if (!tags || !categories || !tasks) return null;
  // Came from a task: go back there. Opened directly: go to Categories.
  const back = () =>
    location.key !== 'default' ? navigate(-1) : navigate('/categories');

  if (!tag)
    return (
      <Stack spacing={2}>
        <Typography variant="h2">This tag isn’t here</Typography>
        <Button
          component={Link}
          to="/categories"
          sx={{ alignSelf: 'flex-start' }}
        >
          Back to Categories
        </Button>
      </Stack>
    );

  const byId = new Map(categories.map((c) => [c.id, c]));
  const count = groups.reduce((n, g) => n + g.tasks.length, 0);

  return (
    <Stack spacing={4}>
      <Stack spacing={2}>
        <IconButton
          onClick={back}
          aria-label="Back"
          sx={{ alignSelf: 'flex-start', ml: -1 }}
        >
          <ArrowLeftIcon size={22} />
        </IconButton>
        <Stack spacing={0.5}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <TagIcon size={28} weight="light" />
            <PageTitle mark={false}>{tag.name}</PageTitle>
          </Stack>
          <Typography color="text.secondary">
            {count === 0
              ? 'No open tasks have this tag.'
              : count === 1
                ? '1 open task'
                : `${count} open tasks`}
          </Typography>
        </Stack>
      </Stack>
      {groups.length === 0 ? (
        <NothingHere>
          Add it to a task from the task’s page, and it will show here.
        </NothingHere>
      ) : (
        groups.map((g) => (
          <Stack key={g.category.id} spacing={1.5}>
            <GroupHeading
              title={g.category.name}
              count={g.tasks.length}
              icon={<CategoryIcon name={g.category.icon} size={22} />}
            />
            <TaskGroup
              tasks={g.tasks}
              categories={byId}
              today={today}
              showDate
              showCategory={false}
            />
          </Stack>
        ))
      )}
    </Stack>
  );
}
