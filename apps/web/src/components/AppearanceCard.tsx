import {
  Alert,
  Box,
  ButtonBase,
  Card,
  CardContent,
  Slider,
  Stack,
  Typography,
} from '@mui/material';
import {
  CHECK_STYLE_LABELS,
  CHECK_STYLES,
  CHECKBOX_ROUNDNESS_MAX,
  CheckStyle,
  DEFAULT_CHECKBOX_ROUNDNESS,
  DEFAULT_ICON_WEIGHT,
  ICON_WEIGHT_LABELS,
  ICON_WEIGHTS,
  type PreferencesUpdate,
  type SessionUser,
} from '@sage/shared';
import { useState } from 'react';
import { api, ApiError } from '../lib/api';
import { useSession, useUser } from '../lib/session';
import { categoryLook } from '../lib/categoryLook';
import { CategoryIcon } from './CategoryIcon';
import { CheckMark } from './CheckMark';

const MAX = CHECKBOX_ROUNDNESS_MAX;

/** Two sample tasks, so a change shows before it's saved. */
function Preview({ radius, style }: { radius: string; style: CheckStyle }) {
  const rows = [
    { title: 'Water the plants', done: false },
    { title: 'Take a morning walk', done: true },
  ];
  return (
    <Stack
      aria-hidden
      spacing={1.5}
      sx={{ mt: 2, p: 2, borderRadius: '16px', bgcolor: 'background.default' }}
    >
      {rows.map((r) => (
        <Stack
          key={r.title}
          direction="row"
          spacing={1.5}
          sx={{ alignItems: 'center' }}
        >
          <CheckMark
            state={r.done ? 'on' : 'off'}
            size={24}
            radius={radius}
            checkStyle={style}
          />
          <Typography color={r.done ? 'text.secondary' : 'text.primary'}>
            {r.title}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

/** How Sage looks for you: checkbox corners and check mark, saved to your account. */
export function AppearanceCard() {
  const user = useUser();
  const { signedIn } = useSession();
  const [error, setError] = useState<string | null>(null);
  const savedRoundness = user.checkboxRoundness ?? DEFAULT_CHECKBOX_ROUNDNESS;
  const savedStyle = user.checkStyle ?? CheckStyle.Check;
  const savedWeight = user.iconWeight ?? DEFAULT_ICON_WEIGHT;
  // While the slider moves, only the preview changes; letting go saves it.
  const [dragging, setDragging] = useState<number | null>(null);
  const roundness = dragging ?? savedRoundness;
  const radius = `${roundness}%`;

  const save = async (change: PreferencesUpdate) => {
    setError(null);
    const before = user;
    // Show it straight away; put it back if the server can't save it.
    signedIn({ ...user, ...change });
    try {
      signedIn(
        await api<SessionUser>('/auth/me', { method: 'PATCH', body: change }),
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
          Appearance
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Choose how your checkboxes and category icons look. Your choices
          follow you to every device.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}

        <Preview radius={radius} style={savedStyle} />

        <Typography variant="subtitle1" sx={{ mt: 3 }} id="checkbox-corners">
          Checkbox shape
        </Typography>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center', mt: 1, px: 0.5 }}
        >
          <CheckMark state="off" size={18} radius="50%" />
          {/* Circle on the left, square on the right: the value runs backwards. */}
          <Slider
            aria-labelledby="checkbox-corners"
            min={0}
            max={MAX}
            step={1}
            value={MAX - roundness}
            onChange={(_, v) => setDragging(MAX - (v as number))}
            onChangeCommitted={(_, v) => {
              setDragging(null);
              const next = MAX - (v as number);
              if (next !== savedRoundness)
                void save({ checkboxRoundness: next });
            }}
            marks={[{ value: MAX - DEFAULT_CHECKBOX_ROUNDNESS }]}
            getAriaValueText={(v) =>
              v === 0 ? 'Circle' : v === MAX ? 'Square' : `${v * 2}% square`
            }
          />
          <CheckMark state="off" size={18} radius="0" />
        </Stack>
        <Stack
          direction="row"
          sx={{ justifyContent: 'space-between', mt: -0.5 }}
        >
          <Typography variant="body2" color="text.secondary">
            Circle
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Square
          </Typography>
        </Stack>

        <Typography variant="subtitle1" sx={{ mt: 3 }} id="check-style">
          Check mark
        </Typography>
        <Box
          role="radiogroup"
          aria-labelledby="check-style"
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
          {CHECK_STYLES.map((style) => {
            const on = style === savedStyle;
            return (
              <ButtonBase
                key={style}
                role="radio"
                aria-checked={on}
                onClick={() => !on && void save({ checkStyle: style })}
                sx={{
                  borderRadius: '12px',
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
                    state="on"
                    size={28}
                    radius={radius}
                    checkStyle={style}
                  />
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: on ? 600 : 400 }}
                  >
                    {CHECK_STYLE_LABELS[style]}
                  </Typography>
                </Stack>
              </ButtonBase>
            );
          })}
        </Box>

        <Typography variant="subtitle1" sx={{ mt: 3 }} id="icon-weight">
          Category icons
        </Typography>
        <Box
          role="radiogroup"
          aria-labelledby="icon-weight"
          sx={{
            mt: 1.5,
            display: 'grid',
            gridTemplateColumns: {
              xs: 'repeat(3, 1fr)',
              sm: 'repeat(6, 1fr)',
            },
            gap: 1.5,
          }}
        >
          {ICON_WEIGHTS.map((weight) => {
            const on = weight === savedWeight;
            return (
              <ButtonBase
                key={weight}
                role="radio"
                aria-checked={on}
                onClick={() => !on && void save({ iconWeight: weight })}
                sx={{
                  borderRadius: '12px',
                  py: 2,
                  px: 1,
                  border: 2,
                  borderColor: on ? 'primary.main' : 'divider',
                  bgcolor: on ? 'background.default' : 'transparent',
                  transition: 'border-color 200ms, background-color 200ms',
                }}
              >
                <Stack spacing={1.25} sx={{ alignItems: 'center' }}>
                  <CategoryIcon
                    name="Leaf"
                    weight={weight}
                    size={28}
                    color={categoryLook.text}
                  />
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: on ? 600 : 400 }}
                  >
                    {ICON_WEIGHT_LABELS[weight]}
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
