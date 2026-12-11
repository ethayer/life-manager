import {
  Box,
  Button,
  ButtonBase,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { PlusIcon } from '@phosphor-icons/react';
import {
  type AffirmationBucket,
  type AffirmationRow,
  can,
  matches,
  Permission,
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
  const readOnly = !!user.viewedBy;
  const manager = can(user, Permission.HouseholdSettings);

  const names = useMemo(
    () => new Map((categories ?? []).map((c) => [c.id, c.name])),
    [categories],
  );
  const live = (phrases ?? [])
    .filter((p) => !p.deletedAt)
    .sort((a, b) => a.text.localeCompare(b.text));
  // Your own may always change; shared ones need a Manager.
  const editable = (p: AffirmationRow) =>
    !readOnly && (p.ownerUserId !== null || manager);

  if (!phrases) return null;

  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2">
          Your phrases
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Tap a phrase to change its words or when it shows. A dot marks the
          ones that fit right now.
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
                          disabled={!editable(p)}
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
                              {p.ownerUserId === null && (
                                <Chip size="small" label="Shared" />
                              )}
                            </Stack>
                          </Stack>
                        </ButtonBase>
                        <Switch
                          checked={p.enabled}
                          disabled={!editable(p)}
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
                {!readOnly && (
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
