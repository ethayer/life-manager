import {
  Alert,
  Box,
  ButtonBase,
  Card,
  CardContent,
  Stack,
  Typography,
} from '@mui/material';
import {
  CHECKBOX_SHAPE_LABELS,
  CHECKBOX_SHAPES,
  type CheckboxShape,
  CheckboxShape as Shapes,
  type SessionUser,
} from '@sage/shared';
import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useSession, useUser } from '../lib/session';
import { checkRadius } from '../theme';
import { CheckMark } from './CheckMark';

/** How Sage looks for you: checkbox shape, saved to your account. */
export function AppearanceCard() {
  const user = useUser();
  const { signedIn } = useSession();
  const [error, setError] = useState<string | null>(null);
  const current = user.checkboxShape ?? Shapes.Soft;

  const choose = async (shape: CheckboxShape) => {
    if (shape === current) return;
    setError(null);
    // Show it straight away; put it back if the server can't save it.
    signedIn({ ...user, checkboxShape: shape });
    try {
      const saved = await api<SessionUser>('/auth/me', {
        method: 'PATCH',
        body: { checkboxShape: shape },
      });
      signedIn(saved);
    } catch (err) {
      signedIn({ ...user, checkboxShape: current });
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
          Appearance
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Choose the checkbox shape you like. It follows you to every device.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
        <Typography variant="subtitle1" sx={{ mt: 3 }} id="checkbox-shape">
          Checkbox shape
        </Typography>
        <Box
          role="radiogroup"
          aria-labelledby="checkbox-shape"
          sx={{
            mt: 1.5,
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(2, 1fr)',
              sm: 'repeat(4, 1fr)',
            },
            gap: 1.5,
          }}
        >
          {CHECKBOX_SHAPES.map((shape) => {
            const on = shape === current;
            return (
              <ButtonBase
                key={shape}
                role="radio"
                aria-checked={on}
                onClick={() => void choose(shape)}
                sx={{
                  borderRadius: 4,
                  py: 2,
                  px: 1,
                  border: 2,
                  borderColor: on ? 'primary.main' : 'divider',
                  bgcolor: on ? 'background.default' : 'transparent',
                  transition: 'border-color 200ms, background-color 200ms',
                }}
              >
                <Stack spacing={1.25} sx={{ alignItems: 'center' }}>
                  <CheckMark
                    state={on ? 'on' : 'off'}
                    size={28}
                    radius={checkRadius[shape]}
                  />
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: on ? 600 : 400 }}
                  >
                    {CHECKBOX_SHAPE_LABELS[shape]}
                  </Typography>
                </Stack>
              </ButtonBase>
            );
          })}
        </Box>
      </CardContent>
    </Card>
  );
}
