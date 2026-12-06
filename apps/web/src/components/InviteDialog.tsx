import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CheckIcon, CopyIcon } from '@phosphor-icons/react';
import {
  type CreatedInvite,
  type CreateInvite,
  type HouseholdRole,
  INVITE_DAYS,
  type InviteKind,
} from '@sage/shared';
import { useState } from 'react';
import { api } from '../lib/api';
import { useAppConfig } from '../lib/appConfig';
import { useSubmit } from '../lib/useForm';

const inviteLink = (token: string) =>
  `${window.location.origin}/invite/${token}`;

/**
 * Makes an invitation and shows its link once, to copy and send.
 * `kind` decides whether it joins this household or starts a new one.
 */
export function InviteDialog({
  open,
  kind,
  householdName,
  onClose,
  onCreated,
}: {
  open: boolean;
  kind: InviteKind;
  householdName: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<HouseholdRole>('member');
  const emailEnabled = useAppConfig()?.emailEnabled ?? false;
  const [sendEmail, setSendEmail] = useState(true);
  const [emailedTo, setEmailedTo] = useState<string | null>(null);
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const reset = () => {
    setDisplayName('');
    setEmail('');
    setRole('member');
    setLink(null);
    setEmailedTo(null);
    setSendEmail(true);
    setCopied(false);
  };
  const close = () => {
    onClose();
    reset();
  };

  const { busy, error, onSubmit } = useSubmit(async () => {
    const body: CreateInvite = {
      kind,
      displayName,
      email,
      householdRole: role,
      sendEmail: emailEnabled && sendEmail && email.trim() !== '',
    };
    const created = await api<CreatedInvite>('/invites', { body });
    setLink(inviteLink(created.token));
    setEmailedTo(created.emailed ? created.email : null);
    onCreated();
  });

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
  };

  const newHousehold = kind === 'household';
  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs">
      <DialogTitle>
        {newHousehold
          ? 'Invite a new household'
          : `Invite someone to ${householdName}`}
      </DialogTitle>
      {link ? (
        <>
          <DialogContent>
            <Stack spacing={2}>
              {emailedTo && (
                <Alert severity="success">Emailed to {emailedTo}.</Alert>
              )}
              <Typography color="text.secondary">
                {emailedTo
                  ? 'You can also send the link yourself.'
                  : 'Send this link however you like.'}{' '}
                It works once and lasts {INVITE_DAYS} days. You won’t see it
                again after closing this.
              </Typography>
              <TextField
                value={link}
                label="Invitation link"
                slotProps={{
                  htmlInput: {
                    readOnly: true,
                    onFocus: (e: React.FocusEvent<HTMLInputElement>) =>
                      e.target.select(),
                  },
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <Button
                          onClick={() => void copy()}
                          startIcon={
                            copied ? (
                              <CheckIcon size={18} />
                            ) : (
                              <CopyIcon size={18} weight="light" />
                            )
                          }
                        >
                          {copied ? 'Copied' : 'Copy'}
                        </Button>
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={close}>Done</Button>
          </DialogActions>
        </>
      ) : (
        <form onSubmit={onSubmit}>
          <DialogContent>
            <Stack spacing={2}>
              {error && <Alert severity="error">{error}</Alert>}
              <Typography color="text.secondary">
                {newHousehold
                  ? 'They’ll set up their own household and manage it. It’s separate from yours.'
                  : 'Name and email are optional. They help you remember who it’s for.'}
              </Typography>
              <TextField
                label="Name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {emailEnabled && email.trim() !== '' && (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={sendEmail}
                      onChange={(e) => setSendEmail(e.target.checked)}
                    />
                  }
                  label="Email the link to them"
                />
              )}
              {!newHousehold && (
                <TextField
                  select
                  label="Role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as HouseholdRole)}
                >
                  <MenuItem value="member">
                    Member: their own tasks and settings
                  </MenuItem>
                  <MenuItem value="manager">
                    Manager: household settings and people too
                  </MenuItem>
                </TextField>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={busy}>
              {busy ? 'Making link…' : 'Make link'}
            </Button>
          </DialogActions>
        </form>
      )}
    </Dialog>
  );
}
