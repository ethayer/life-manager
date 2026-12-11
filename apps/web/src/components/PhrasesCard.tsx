import {
  Box,
  Button,
  ButtonBase,
  Card,
  CardContent,
  Divider,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { PlusIcon } from '@phosphor-icons/react';
import {
  type AffirmationBucket,
  type AffirmationRow,
  canEditPhrases,
  DEFAULT_AFFIRMATIONS,
  matches,
} from '@sage/shared';
import { Fragment, useMemo, useState } from 'react';
import { useAffirmations, useMoment } from '../lib/kindWords';
import { usePhraseActions } from '../lib/phraseActions';
import { describeConditions, KINDS } from '../lib/phraseWords';
import { useUser } from '../lib/session';
import { useCategories } from '../lib/useTaskData';
import { PhraseDialog } from './PhraseDialog';

type Editing =
  | { kind: 'new'; bucket: AffirmationBucket }
  | { kind: 'edit'; phrase: AffirmationRow };

/**
 * Settings > Words of affirmation: every phrase, by kind, with the rules
 * that say when it shows. Tap one to change it.
 */
export function PhrasesCard() {
  const user = useUser();
  const phrases = useAffirmations();
  const categories = useCategories();
  const moment = useMoment();
  const actions = usePhraseActions();
  const [editing, setEditing] = useState<Editing | null>(null);
  // One set for the household, looked after by its Managers and Admins.
  const editor = !user.viewedBy && canEditPhrases(user);

  const names = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c.name])),
    [categories],
  );
  const live = (phrases ?? [])
    .filter((p) => !p.deletedAt)
    .sort((a, b) => a.text.localeCompare(b.text));

  if (!phrases) return null;
  // Starting phrases that were archived or removed, to offer back.
  const liveKeys = new Set(live.map((p) => p.defaultKey));
  const missing = DEFAULT_AFFIRMATIONS.filter(
    (d) => !liveKeys.has(d.key),
  ).length;

  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2">
          Your phrases
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          {editor
            ? 'Everyone in your household shares these. Tap one to change its words or when it shows. A dot marks the ones that fit right now.'
            : 'Your household’s Managers look after these. A dot marks the ones that fit right now.'}
        </Typography>

        <Stack spacing={3} sx={{ mt: 3 }}>
          {KINDS.map((k) => {
            const rows = live.filter((p) => p.bucket === k.value);
            return (
              <Stack key={k.value} component="section" aria-label={k.label}>
                <Typography
                  variant="overline"
                  color="text.secondary"
                  sx={{ letterSpacing: '0.08em' }}
                >
                  {k.label}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {k.hint}
                </Typography>
                {rows.map((p, i) => {
                  const now = p.enabled && !!moment && matches(p, moment);
                  return (
                    <Fragment key={p.id}>
                      {i > 0 && <Divider />}
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: 'center', py: 0.5 }}
                      >
                        <ButtonBase
                          disabled={!editor}
                          onClick={() =>
                            setEditing({ kind: 'edit', phrase: p })
                          }
                          sx={{
                            flex: 1,
                            minWidth: 0,
                            justifyContent: 'flex-start',
                            textAlign: 'left',
                            borderRadius: '12px',
                            px: 1,
                            py: 1,
                            ml: -1,
                          }}
                        >
                          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ alignItems: 'center' }}
                            >
                              <Box
                                aria-label={now ? 'Fits right now' : undefined}
                                sx={{
                                  width: 8,
                                  height: 8,
                                  flexShrink: 0,
                                  borderRadius: '50%',
                                  bgcolor: now ? 'primary.main' : 'transparent',
                                }}
                              />
                              <Typography
                                sx={{
                                  overflowWrap: 'anywhere',
                                  color: p.enabled
                                    ? 'text.primary'
                                    : 'text.disabled',
                                }}
                              >
                                {p.text}
                              </Typography>
                            </Stack>
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ alignItems: 'center', pl: 2 }}
                            >
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                {describeConditions(p.conditions, (id) =>
                                  names.get(id),
                                )}
                              </Typography>
                            </Stack>
                          </Stack>
                        </ButtonBase>
                        <Switch
                          checked={p.enabled}
                          disabled={!editor}
                          onChange={(e) =>
                            void actions.update(p.id, {
                              enabled: e.target.checked,
                            })
                          }
                          slotProps={{
                            input: {
                              'aria-label': `Show “${p.text}”`,
                            },
                          }}
                        />
                      </Stack>
                    </Fragment>
                  );
                })}
                {editor && (
                  <Button
                    size="small"
                    startIcon={<PlusIcon size={16} weight="light" />}
                    onClick={() => setEditing({ kind: 'new', bucket: k.value })}
                    sx={{ alignSelf: 'flex-start', mt: 0.5, ml: -1 }}
                  >
                    Add a phrase
                  </Button>
                )}
              </Stack>
            );
          })}
        </Stack>
        {editor && missing > 0 && (
          <Button
            size="small"
            color="inherit"
            onClick={() => void actions.bringBackDefaults(phrases)}
            sx={{ mt: 3, ml: -1, color: 'text.secondary' }}
          >
            Bring back{' '}
            {missing === 1
              ? 'one starting phrase'
              : `${missing} starting phrases`}
          </Button>
        )}
      </CardContent>

      {editing?.kind === 'new' && (
        <PhraseDialog
          bucket={editing.bucket}
          onClose={() => setEditing(null)}
          onSave={(draft) => void actions.add(draft)}
        />
      )}
      {editing?.kind === 'edit' && (
        <PhraseDialog
          phrase={editing.phrase}
          onClose={() => setEditing(null)}
          onSave={(draft) => void actions.update(editing.phrase.id, draft)}
          onArchive={() => void actions.archive(editing.phrase.id)}
        />
      )}
    </Card>
  );
}
