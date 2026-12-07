import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Stack,
  Typography,
} from '@mui/material';
import { listView } from '@sage/shared';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CategoryIcon } from '../components/CategoryIcon';
import { categoryLook } from '../lib/categoryLook';
import { useNow } from '../lib/device';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';
import { desktopTypeOverrides } from '../theme';

/** One card per category, with what's on today and what's open. */
export function CategoriesScreen() {
  const categories = useCategories();
  const tasks = useTasks();
  const now = useNow();
  const today = useTaskActions().today();

  const counts = useMemo(() => {
    const m = new Map<string, { today: number; open: number }>();
    for (const c of categories ?? []) {
      const v = listView(
        (tasks ?? []).filter((t) => t.categoryId === c.id),
        today,
        now,
      );
      m.set(c.id, {
        today: v.today.length,
        open: v.today.length + v.upcoming.length + v.someday.length,
      });
    }
    return m;
  }, [categories, tasks, today, now]);

  return (
    <Stack spacing={3}>
      <Typography variant="h1" sx={{ fontSize: desktopTypeOverrides.greeting }}>
        Categories
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' },
        }}
      >
        {(categories ?? []).map((c) => {
          const look = categoryLook(c.color);
          const n = counts.get(c.id);
          return (
            <Card key={c.id}>
              <CardActionArea
                component={Link}
                to={`/categories/${c.id}`}
                sx={{ height: '100%' }}
              >
                <CardContent>
                  <Stack spacing={2}>
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: 3,
                        bgcolor: look.tint,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <CategoryIcon name={c.icon} size={24} color={look.text} />
                    </Box>
                    <Box>
                      <Typography variant="subtitle1">{c.name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {!n?.open
                          ? 'Nothing open'
                          : n.today
                            ? `${n.today} today · ${n.open} open`
                            : `${n.open} open`}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </CardActionArea>
            </Card>
          );
        })}
      </Box>
    </Stack>
  );
}
