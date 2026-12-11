import { Alert, Card, CardContent, Typography } from '@mui/material';
import { AffirmationLevel, type SessionUser } from '@sage/shared';
import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useSession, useUser } from '../lib/session';
import { PillSwitch } from './PillSwitch';

const OPTIONS = [
  { value: AffirmationLevel.Many, label: 'Many places' },
  { value: AffirmationLevel.Few, label: 'A few places' },
  { value: AffirmationLevel.Off, label: 'Off' },
] as const;

const WHERE: Record<AffirmationLevel, string> = {
  many: 'On Today, and also on tasks, categories, goals and in small notes when you finish or set something aside.',
  few: 'On Today only: the greeting, one kind line, and a quiet word when everything is done.',
  off: 'No kind words anywhere. Today keeps a plain greeting.',
};

/** How many places kind words show up, saved to your account. */
export function AffirmationsCard() {
  const user = useUser();
  const { signedIn } = useSession();
  const [error, setError] = useState<string | null>(null);
  const level = user.affirmationLevel ?? AffirmationLevel.Few;

  const save = async (next: AffirmationLevel) => {
    if (next === level) return;
    setError(null);
    const before = user;
    // Show it straight away; put it back if the server can't save it.
    signedIn({ ...user, affirmationLevel: next });
    try {
      signedIn(
        await api<SessionUser>('/auth/me', {
          method: 'PATCH',
          body: { affirmationLevel: next },
        }),
      );
    } catch (err) {
      signedIn(before);
      setError(
        err instanceof ApiError
          ? err.message
          : 'Sage couldn’t save that just now. Please try again.',
      );
    }
  };

  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2">
          Words of affirmation
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Kind words that follow the time of day and how your day is going.
          Choose how often you see them.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>
          Show kind words in
        </Typography>
        <PillSwitch
          value={level}
          options={OPTIONS}
          onChange={(next) => void save(next)}
          label="Show kind words in"
        />
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 1.5 }}
          role="status"
        >
          {WHERE[level]}
        </Typography>
      </CardContent>
    </Card>
  );
}
