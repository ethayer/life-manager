import { alpha, Box, Chip, InputBase, Stack, Typography } from '@mui/material';
import { MagnifyingGlassIcon, PlusIcon } from '@phosphor-icons/react';
import { TAG_NAME_MAX } from '@sage/shared';
import { useMemo, useState } from 'react';
import { sameTagName, useTagActions, useTagCounts, useTags } from '../lib/tags';
import { useTasks } from '../lib/useTaskData';
import { TagChip } from './TagChip';

/**
 * Every tag as a cloud of chips, most used first. Tap one to add it.
 * Typing narrows the cloud; when no tag matches the words, a new tag
 * with that name can be made (Enter, or the "Add" chip).
 */
export function TagCloud({
  selected,
  onAdd,
  autoFocus,
}: {
  /** Tags the task already has: left out of the cloud. */
  selected: string[];
  onAdd: (tagId: string) => void;
  autoFocus?: boolean;
}) {
  const tags = useTags();
  const counts = useTagCounts(useTasks());
  const tagActions = useTagActions();
  const [text, setText] = useState('');
  const query = text.trim().toLocaleLowerCase();

  const shown = useMemo(() => {
    const have = new Set(selected);
    return (tags ?? [])
      .filter((t) => !have.has(t.id))
      .filter((t) => !query || t.name.toLocaleLowerCase().includes(query))
      .sort(
        (a, b) =>
          // Names that start with the words come first while typing.
          Number(b.name.toLocaleLowerCase().startsWith(query)) -
            Number(a.name.toLocaleLowerCase().startsWith(query)) ||
          (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0) ||
          a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      );
  }, [tags, selected, query, counts]);

  // The task may already have the exact tag typed.
  const already = (tags ?? []).find(
    (t) => selected.includes(t.id) && sameTagName(t.name, text),
  );
  const canCreate = !!query && !shown.length && !already;

  const add = (id: string) => {
    onAdd(id);
    setText('');
  };
  const create = async () => {
    if (!canCreate) return;
    add(await tagActions.create(text.trim()));
  };

  return (
    <Stack spacing={1.5}>
      <Stack
        direction="row"
        spacing={1}
        sx={(t) => ({
          alignItems: 'center',
          px: 1.5,
          py: 0.75,
          borderRadius: '12px',
          border: 1,
          borderColor: alpha(t.palette.primary.main, 0.35),
          bgcolor: 'background.paper',
        })}
      >
        <MagnifyingGlassIcon size={18} weight="light" />
        <InputBase
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, TAG_NAME_MAX))}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            const exact = shown.find((t) => sameTagName(t.name, text));
            if (exact ?? shown[0]) add((exact ?? shown[0]).id);
            else void create();
          }}
          placeholder={tags?.length ? 'Find or add a tag' : 'Add a tag'}
          inputProps={{
            'aria-label': 'Find or add a tag',
            enterKeyHint: 'done',
          }}
          sx={{ flex: 1, typography: 'body2' }}
        />
      </Stack>
      <Box
        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}
        role="list"
        aria-label="Your tags"
      >
        {shown.map((t) => (
          <TagChip
            key={t.id}
            role="listitem"
            on={false}
            label={t.name}
            onClick={() => add(t.id)}
            aria-label={`Add ${t.name}`}
          />
        ))}
        {canCreate && (
          <Chip
            size="small"
            variant="outlined"
            icon={<PlusIcon size={14} weight="bold" />}
            label={`Add “${text.trim()}”`}
            onClick={() => void create()}
            sx={(t) => ({
              height: 30,
              borderRadius: '15px',
              borderStyle: 'dashed',
              borderColor: alpha(t.palette.primary.main, 0.6),
              typography: 'body2',
              color: 'text.primary',
            })}
          />
        )}
      </Box>
      {!query && !shown.length && (
        <Typography variant="body2" color="text.secondary">
          {tags?.length
            ? 'This task has all your tags.'
            : 'No tags yet. Type one to make it.'}
        </Typography>
      )}
      {!!query && already && !shown.length && (
        <Typography variant="body2" color="text.secondary">
          This task already has “{already.name}”.
        </Typography>
      )}
    </Stack>
  );
}
