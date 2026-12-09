import { Box, Button, Stack, Typography } from '@mui/material';
import { LeafIcon } from '@phosphor-icons/react';
import { Link, useSearchParams } from 'react-router-dom';
import { categoryLook } from '../lib/categoryLook';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';
import { CategoryIcon } from './CategoryIcon';
import { RichTextField } from './richText/RichTextField';
import { CategoryTaskGroups, NothingHere } from './CategoryTaskGroups';

const ASIDE_WIDTH = 400;

/** Desktop Categories: the chosen category's tasks, in a white panel. */
export function CategoryAside() {
  const [params] = useSearchParams();
  const id = params.get('category');
  const categories = useCategories();
  const tasks = useTasks();
  const actions = useTaskActions();
  const today = actions.today();
  const category = categories?.find((c) => c.id === id);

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
        simple
        sx={{
          typography: 'body2',
          color: 'text.secondary',
          mt: '12px !important',
        }}
      />
      <CategoryTaskGroups
        categoryId={category.id}
        tasks={tasks ?? []}
        today={today}
        flat
        spacing={3}
        empty={<NothingHere>Nothing here yet.</NothingHere>}
      />
    </Stack>
  );
}
