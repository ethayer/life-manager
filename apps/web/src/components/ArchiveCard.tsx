import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { ArchiveIcon, ArrowCounterClockwiseIcon } from '@phosphor-icons/react';
import {
  type AffirmationRow,
  ARCHIVE_DAYS,
  archiveDaysLeft,
  type CategoryRow,
  canEditPhrases,
  type GoalRow,
  inArchive,
  type TaskRow,
} from '@sage/shared';
import { Fragment, type ReactNode, useState } from 'react';
import { categoryLook } from '../lib/categoryLook';
import { useArchivedGoals } from '../lib/goals';
import { useAffirmations } from '../lib/kindWords';
import { usePhraseActions } from '../lib/phraseActions';
import { useUser } from '../lib/session';
import { useArchive, useTaskActions, useTasks } from '../lib/useTaskData';
import { CategoryIcon } from './CategoryIcon';
import { ConfirmDialog } from './ConfirmDialog';

const DAY = 86_400_000;

function archivedWhen(deletedAt: string, now = new Date()) {
  const days = Math.floor(
    (now.getTime() - new Date(deletedAt).getTime()) / DAY,
  );
  if (days < 1) return 'Archived today';
  if (days === 1) return 'Archived yesterday';
  return `Archived ${days} days ago`;
}

function removedIn(deletedAt: string) {
  const left = archiveDaysLeft(deletedAt);
  if (left < 1) return 'removed today';
  if (left === 1) return 'removed tomorrow';
  return `removed in ${left} days`;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

type Pending =
  | { kind: 'task'; row: TaskRow }
  | { kind: 'category'; row: CategoryRow }
  | { kind: 'goal'; row: GoalRow }
  | { kind: 'phrase'; row: AffirmationRow };

function ArchiveRow({
  icon,
  title,
  detail,
  onRestore,
  onDelete,
}: {
  icon: string | undefined;
  title: string;
  detail: string;
  onRestore: () => void;
  onDelete: () => void;
}) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ alignItems: 'flex-start', py: 1.5 }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          flexShrink: 0,
          borderRadius: '12px',
          bgcolor: categoryLook.tint,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <CategoryIcon name={icon} size={22} color={categoryLook.text} />
      </Box>
      <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ fontWeight: 500, overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {detail}
        </Typography>
        <Stack
          direction="row"
          sx={{ gap: 1, flexWrap: 'wrap', ml: -1, mt: 0.5 }}
        >
          <Button
            size="small"
            startIcon={<ArrowCounterClockwiseIcon size={16} weight="light" />}
            onClick={onRestore}
          >
            Restore
          </Button>
          <Button
            size="small"
            color="inherit"
            onClick={onDelete}
            sx={{ color: 'text.secondary' }}
          >
            Delete now
          </Button>
        </Stack>
      </Stack>
    </Stack>
  );
}

/**
 * Settings > Archive: what you've archived, for 30 days. Restore brings it
 * back; Delete now (or the 30 days running out) removes it for good.
 */
export function ArchiveCard() {
  const archive = useArchive();
  const live = useTasks();
  const actions = useTaskActions();
  const user = useUser();
  const allPhrases = useAffirmations();
  const phraseActions = usePhraseActions();
  const goals = useArchivedGoals();
  const [pending, setPending] = useState<Pending | null>(null);

  if (!archive || !allPhrases || !goals) return null;
  const { categories, tasks, allCategories } = archive;
  // Only the people who look after phrases can bring them back.
  const phrases = allPhrases
    .filter((p) => canEditPhrases(user) && !user.viewedBy && inArchive(p))
    .sort((a, b) => b.deletedAt!.localeCompare(a.deletedAt!));
  const empty =
    !categories.length && !goals.length && !tasks.length && !phrases.length;

  const taskCount = (categoryId: string) =>
    (live ?? []).filter((t) => t.categoryId === categoryId).length;

  const section = (label: string, rows: ReactNode[]) =>
    rows.length > 0 && (
      <Stack>
        <Typography
          variant="overline"
          color="text.secondary"
          sx={{ letterSpacing: '0.08em' }}
        >
          {label}
        </Typography>
        {rows.map((r, i) => (
          <Fragment key={i}>
            {i > 0 && <Divider />}
            {r}
          </Fragment>
        ))}
      </Stack>
    );

  return (
    <Card>
      <CardContent>
        <Stack spacing={3}>
          <Typography variant="body2" color="text.secondary">
            Archived things rest here for {ARCHIVE_DAYS} days, in case you want
            them back. After that they’re removed.
          </Typography>

          {empty ? (
            <Stack spacing={1} sx={{ alignItems: 'center', py: 4 }}>
              <ArchiveIcon size={32} weight="light" color={categoryLook.text} />
              <Typography color="text.secondary">
                Nothing in the Archive.
              </Typography>
            </Stack>
          ) : (
            <>
              {section(
                'Categories',
                categories.map((c) => {
                  const n = taskCount(c.id);
                  return (
                    <ArchiveRow
                      key={c.id}
                      icon={c.icon}
                      title={c.name}
                      detail={`${archivedWhen(c.deletedAt!)}, ${removedIn(c.deletedAt!)}${
                        n ? ` · ${plural(n, 'task')}` : ''
                      }`}
                      onRestore={() => void actions.restoreCategory(c.id)}
                      onDelete={() => setPending({ kind: 'category', row: c })}
                    />
                  );
                }),
              )}
              {section(
                'Goals',
                goals.map((g) => {
                  const n = (live ?? []).filter(
                    (t) => t.goalId === g.id,
                  ).length;
                  return (
                    <ArchiveRow
                      key={g.id}
                      icon="Plant"
                      title={g.title}
                      detail={`${archivedWhen(g.deletedAt!)}, ${removedIn(g.deletedAt!)}${
                        n ? ` · ${plural(n, 'task')}` : ''
                      }`}
                      onRestore={() => void actions.restoreGoal(g.id)}
                      onDelete={() => setPending({ kind: 'goal', row: g })}
                    />
                  );
                }),
              )}
              {section(
                'Tasks',
                tasks.map((t) => {
                  const cat = allCategories.get(t.categoryId);
                  return (
                    <ArchiveRow
                      key={t.id}
                      icon={cat?.icon}
                      title={t.title}
                      detail={`${cat ? `${cat.name} · ` : ''}${archivedWhen(
                        t.deletedAt!,
                      )}, ${removedIn(t.deletedAt!)}`}
                      onRestore={() => void actions.restoreTask(t, cat)}
                      onDelete={() => setPending({ kind: 'task', row: t })}
                    />
                  );
                }),
              )}
              {section(
                'Phrases',
                phrases.map((p) => (
                  <ArchiveRow
                    key={p.id}
                    icon="Leaf"
                    title={p.text}
                    detail={`${archivedWhen(p.deletedAt!)}, ${removedIn(p.deletedAt!)}`}
                    onRestore={() => void phraseActions.restore(p.id)}
                    onDelete={() => setPending({ kind: 'phrase', row: p })}
                  />
                )),
              )}
            </>
          )}
        </Stack>
      </CardContent>

      <ConfirmDialog
        open={!!pending}
        title={
          pending?.kind === 'category'
            ? 'Delete this category?'
            : pending?.kind === 'goal'
              ? 'Delete this goal?'
              : pending?.kind === 'phrase'
                ? 'Delete this phrase?'
                : 'Delete this task?'
        }
        confirm="Delete"
        onConfirm={() => {
          if (!pending) return;
          if (pending.kind === 'phrase')
            void phraseActions.deleteNow(pending.row.id);
          else void actions.deleteNow(pending.kind, pending.row.id);
        }}
        onClose={() => setPending(null)}
      >
        {pending?.kind === 'category'
          ? `“${pending.row.name}” will be removed now instead of in ${archiveDaysLeft(
              pending.row.deletedAt!,
            )} days, and can’t be restored. Its tasks stay, without a category.`
          : pending?.kind === 'goal'
            ? `“${pending.row.title}” will be removed now and can’t be restored. Its tasks stay on your lists, without the goal.`
            : pending
              ? `“${pending.kind === 'phrase' ? pending.row.text : pending.row.title}” will be removed now and can’t be restored.`
              : ''}
      </ConfirmDialog>
    </Card>
  );
}
