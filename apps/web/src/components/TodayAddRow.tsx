import {
  Box,
  Button,
  ButtonBase,
  InputBase,
  ListItemIcon,
  Menu,
  MenuItem,
  Stack,
  Tooltip,
} from '@mui/material';
import { PlusIcon, SparkleIcon } from '@phosphor-icons/react';
import { useMemo, useState } from 'react';
import { categoryLook } from '../lib/categoryLook';
import {
  defaultCategoryId,
  LAST_CATEGORY,
  useCategoryGuesser,
} from '../lib/categoryGuess';
import { useCategories, useTaskActions, useTasks } from '../lib/useTaskData';
import { sage } from '../theme/tokens';
import { CategoryIcon } from './CategoryIcon';
import { useTaskMatchPicker } from './TaskMatches';

/**
 * Under Today's list: type a title and add it for today. The category
 * chip guesses where it belongs as you type; tap it to choose, and a
 * category you chose stays put.
 */
export function TodayAddRow({ today }: { today: string }) {
  const actions = useTaskActions();
  const categories = useCategories() ?? [];
  const tasks = useTasks() ?? [];
  const guesser = useCategoryGuesser();
  const [title, setTitle] = useState('');
  /** A category chosen by hand, which no guess replaces. */
  const [picked, setPicked] = useState<string | null>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const guess = useMemo(() => guesser.guess(title), [guesser, title]);
  const pickedStill = categories.some((c) => c.id === picked) ? picked : null;
  const categoryId = pickedStill ?? guess ?? defaultCategoryId(categories);
  const suggested = !pickedStill && !!guess;
  const current = categories.find((c) => c.id === categoryId);

  const matches = useTaskMatchPicker({
    title,
    forDate: today,
    onAddNew: () => add(),
    onReused: () => {
      setTitle('');
      setPicked(null);
    },
  });

  function add() {
    if (!current) return;
    const t = title.trim();
    if (!t) return;
    const order = tasks
      .filter((x) => x.categoryId === current.id)
      .map((x) => x.sortOrder);
    void actions.addTask(
      current.id,
      t,
      order.length ? Math.max(...order) + 1 : 0,
      today,
    );
    localStorage.setItem(LAST_CATEGORY, current.id);
    setTitle('');
    setPicked(null);
  }

  if (!current) return null;

  const row = (
    <Box
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        matches.submit();
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        pl: 1.5,
        pr: 0.5,
        py: 0.25,
        borderRadius: 2,
        bgcolor: 'rgba(231, 239, 226, 0.6)',
        transition: 'box-shadow 200ms',
        '&:focus-within': (t) => ({
          boxShadow: `0 0 0 2px ${t.palette.primary.main}`,
        }),
      }}
    >
      <PlusIcon size={18} color={sage.primaryText} aria-hidden />
      <InputBase
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={matches.onKeyDown}
        placeholder="Add a task for today…"
        inputProps={{ 'aria-label': 'Add a task for today', maxLength: 300 }}
        sx={{ flex: 1, minWidth: 0, py: 0.75 }}
      />
      <Tooltip
        title={suggested ? 'Suggested from your tasks. Tap to change.' : ''}
      >
        <ButtonBase
          onClick={(e) => setAnchor(e.currentTarget)}
          aria-label={`Category: ${current.name}${
            suggested ? ', suggested' : ''
          }. Change`}
          sx={{
            gap: 0.75,
            px: 1.25,
            py: 0.5,
            maxWidth: '40%',
            flexShrink: 1,
            borderRadius: 1,
            bgcolor: 'background.paper',
            color: categoryLook.text,
            typography: 'body2',
            whiteSpace: 'nowrap',
          }}
        >
          <CategoryIcon
            name={current.icon}
            size={16}
            color={categoryLook.text}
          />
          <Box
            component="span"
            sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {current.name}
          </Box>
          {suggested && (
            <SparkleIcon
              size={14}
              weight="fill"
              aria-hidden
              style={{ flexShrink: 0, opacity: 0.8 }}
            />
          )}
        </ButtonBase>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {categories.map((c) => (
          <MenuItem
            key={c.id}
            selected={c.id === current.id}
            onClick={() => {
              setPicked(c.id);
              setAnchor(null);
            }}
          >
            <ListItemIcon>
              <CategoryIcon name={c.icon} size={18} color={categoryLook.text} />
            </ListItemIcon>
            {c.name}
          </MenuItem>
        ))}
      </Menu>
      <Button type="submit" size="small" disabled={!title.trim()}>
        Add
      </Button>
    </Box>
  );

  return (
    <Stack spacing={1}>
      {row}
      {matches.list}
    </Stack>
  );
}
