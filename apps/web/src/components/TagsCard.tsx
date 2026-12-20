import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  IconButton,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { PencilSimpleIcon, TagIcon, TrashIcon } from '@phosphor-icons/react';
import { TAG_NAME_MAX, type TagRow } from '@sage/shared';
import { Fragment, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { categoryLook } from '../lib/categoryLook';
import { sameTagName, useTagActions, useTagCounts, useTags } from '../lib/tags';
import { useTasks } from '../lib/useTaskData';
import { ConfirmDialog } from './ConfirmDialog';

const plural = (n: number) => (n === 1 ? '1 task' : `${n} tasks`);

/** One tag: its name and task count, or the box to rename it. */
function TagLine({
  tag,
  count,
  tags,
  onDelete,
}: {
  tag: TagRow;
  count: number;
  tags: TagRow[];
  onDelete: () => void;
}) {
  const actions = useTagActions();
  const [name, setName] = useState<string | null>(null);
  const clash =
    name !== null &&
    tags.find((t) => t.id !== tag.id && sameTagName(t.name, name));
  const save = () => {
    const v = name?.trim();
    if (!v || clash) return;
    if (v !== tag.name) void actions.rename(tag.id, v);
    setName(null);
  };

  if (name !== null)
    return (
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', py: 1 }}>
        <TextField
          autoFocus
          size="small"
          label="Tag name"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, TAG_NAME_MAX))}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save();
            if (e.key === 'Escape') setName(null);
          }}
          error={!!clash}
          helperText={clash ? `You already have “${clash.name}”.` : undefined}
          sx={{ flex: 1 }}
        />
        <Button onClick={() => setName(null)} sx={{ mt: 0.25 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={save}
          disabled={!name.trim() || !!clash}
          sx={{ mt: 0.25 }}
        >
          Save
        </Button>
      </Stack>
    );

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', py: 1 }}>
      <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
        <Link
          component={RouterLink}
          to={`/tags/${tag.id}`}
          underline="hover"
          color="text.primary"
          sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}
        >
          {tag.name}
        </Link>
        <Typography variant="body2" color="text.secondary">
          {count ? plural(count) : 'Not on any tasks'}
        </Typography>
      </Stack>
      <IconButton
        aria-label={`Rename ${tag.name}`}
        onClick={() => setName(tag.name)}
        sx={{ color: 'text.secondary' }}
      >
        <PencilSimpleIcon size={20} weight="light" />
      </IconButton>
      <IconButton
        aria-label={`Delete ${tag.name}`}
        onClick={onDelete}
        sx={{ color: 'text.secondary' }}
      >
        <TrashIcon size={20} weight="light" />
      </IconButton>
    </Stack>
  );
}

/**
 * Settings > Tags: every tag with how many tasks have it. Rename one, or
 * delete it, which only takes the label off its tasks.
 */
export function TagsCard() {
  const tags = useTags();
  const counts = useTagCounts(useTasks());
  const actions = useTagActions();
  const [deleting, setDeleting] = useState<TagRow | null>(null);
  if (!tags) return null;
  const n = deleting ? (counts.get(deleting.id) ?? 0) : 0;

  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Tags are labels that work across categories, like errand or
            5-minutes. Add them to a task from the task’s page.
          </Typography>
          {tags.length === 0 ? (
            <Stack spacing={1} sx={{ alignItems: 'center', py: 4 }}>
              <TagIcon size={32} weight="light" color={categoryLook.text} />
              <Typography color="text.secondary">No tags yet.</Typography>
            </Stack>
          ) : (
            <Box>
              {tags.map((t, i) => (
                <Fragment key={t.id}>
                  {i > 0 && <Divider />}
                  <TagLine
                    tag={t}
                    tags={tags}
                    count={counts.get(t.id) ?? 0}
                    onDelete={() => setDeleting(t)}
                  />
                </Fragment>
              ))}
            </Box>
          )}
        </Stack>
      </CardContent>
      <ConfirmDialog
        open={!!deleting}
        title={`Delete “${deleting?.name ?? ''}”?`}
        confirm="Delete"
        onConfirm={() => {
          if (deleting) void actions.remove(deleting.id);
          setDeleting(null);
        }}
        onClose={() => setDeleting(null)}
      >
        {n
          ? `It comes off ${plural(n)}. The tasks themselves stay as they are.`
          : 'No tasks have this tag.'}
      </ConfirmDialog>
    </Card>
  );
}
