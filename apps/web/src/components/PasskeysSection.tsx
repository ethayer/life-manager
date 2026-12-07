import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Tooltip,
} from '@mui/material';
import {
  FingerprintIcon,
  PencilSimpleIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import type { PasskeyView } from '@sage/shared';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../lib/api';
import {
  addPasskey,
  passkeyCancelled,
  passkeyErrorMessage,
  supportsPasskeys,
} from '../lib/passkeys';
import { useStepUp } from '../lib/useStepUp';
import { SettingRow } from './SettingRow';

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

/** Settings → Security: your passkeys, and adding one on this device. */
export function PasskeysSection({ onChange }: { onChange: () => void }) {
  const [passkeys, setPasskeys] = useState<PasskeyView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<PasskeyView | null>(null);
  const [label, setLabel] = useState('');
  const { guard, dialog } = useStepUp();

  const refresh = useCallback(() => {
    void api<PasskeyView[]>('/auth/passkeys').then(setPasskeys);
  }, []);
  useEffect(refresh, [refresh]);

  const changed = () => {
    refresh();
    onChange();
  };

  const add = async () => {
    setError(null);
    try {
      const added = await guard(addPasskey);
      if (added) changed();
    } catch (err) {
      if (!passkeyCancelled(err)) setError(passkeyErrorMessage(err));
    }
  };

  const remove = async (p: PasskeyView) => {
    setError(null);
    try {
      await guard(() => api(`/auth/passkeys/${p.id}`, { method: 'DELETE' }));
      changed();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Couldn’t reach Sage.');
    }
  };

  const rename = async () => {
    if (!renaming) return;
    await api(`/auth/passkeys/${renaming.id}`, {
      method: 'PATCH',
      body: { label },
    });
    setRenaming(null);
    refresh();
  };

  return (
    <>
      <SettingRow
        icon={FingerprintIcon}
        title="Passkeys"
        description={
          passkeys.length
            ? 'Sign in with your face, fingerprint or device PIN. No code needed.'
            : 'Sign in with your face, fingerprint or device PIN, in one step.'
        }
        status={
          passkeys.length
            ? { label: `${passkeys.length} added`, on: true }
            : { label: 'None yet' }
        }
        actions={
          supportsPasskeys() && (
            <Button onClick={() => void add()}>Add a passkey</Button>
          )
        }
      >
        {error && (
          <Alert severity="error" sx={{ mt: 1 }}>
            {error}
          </Alert>
        )}
        {passkeys.length > 0 && (
          <List dense disablePadding>
            {passkeys.map((p) => (
              <ListItem
                key={p.id}
                disableGutters
                secondaryAction={
                  <Stack direction="row">
                    <Tooltip title="Rename">
                      <IconButton
                        aria-label={`Rename ${p.label}`}
                        onClick={() => {
                          setRenaming(p);
                          setLabel(p.label);
                        }}
                      >
                        <PencilSimpleIcon size={18} weight="light" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Remove">
                      <IconButton
                        edge="end"
                        aria-label={`Remove ${p.label}`}
                        onClick={() => void remove(p)}
                      >
                        <TrashIcon size={18} weight="light" />
                      </IconButton>
                    </Tooltip>
                  </Stack>
                }
              >
                <ListItemText
                  primary={p.label}
                  secondary={[
                    p.synced ? 'Synced' : 'This device only',
                    p.lastUsedAt
                      ? `last used ${shortDate(p.lastUsedAt)}`
                      : `added ${shortDate(p.createdAt)}`,
                  ].join(' · ')}
                />
              </ListItem>
            ))}
          </List>
        )}
      </SettingRow>

      <Dialog
        open={!!renaming}
        onClose={() => setRenaming(null)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Rename passkey</DialogTitle>
        <DialogContent>
          <TextField
            label="Name"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            fullWidth
            autoFocus
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRenaming(null)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!label.trim()}
            onClick={() => void rename()}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
      {dialog}
    </>
  );
}
