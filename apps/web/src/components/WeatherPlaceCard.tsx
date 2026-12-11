import {
  Alert,
  Button,
  Card,
  CardContent,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  canEditPhrases,
  type WeatherPlace,
  type WeatherView,
} from '@sage/shared';
import { type FormEvent, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { WEATHER } from '../lib/phraseWords';
import { useUser } from '../lib/session';
import { keepWeather, useWeatherView } from '../lib/weather';

/** Fahrenheit where people expect it, Celsius elsewhere. */
function temperature(c: number) {
  const fahrenheit = /^en-(US|LR)|^my\b/.test(navigator.language);
  return fahrenheit
    ? `${Math.round((c * 9) / 5 + 32)}°F`
    : `${Math.round(c)}°C`;
}

function nowLine(view: WeatherView) {
  if (view.tempC === null) return 'No reading yet. Sage will try again soon.';
  const sky = WEATHER.filter((w) => view.weather.includes(w.value))
    .map((w) => w.label.toLowerCase())
    .join(', ');
  return `Now: ${temperature(view.tempC)}${sky ? `, ${sky}` : ''}.`;
}

/**
 * Settings > Affirmations: the town the household's weather comes from.
 * Managers choose it; everyone sees it.
 */
export function WeatherPlaceCard() {
  const user = useUser();
  const editor = !user.viewedBy && canEditPhrases(user);
  const view = useWeatherView(user.householdId);
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<WeatherPlace[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fail = (err: unknown) =>
    setError(
      err instanceof ApiError
        ? err.message
        : 'Sage couldn’t reach the server just now. Please try again.',
    );

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true);
    setError(null);
    try {
      setFound(
        await api<WeatherPlace[]>(
          `/weather/places?q=${encodeURIComponent(query.trim())}`,
        ),
      );
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const choose = async (place: WeatherPlace | null) => {
    setBusy(true);
    setError(null);
    try {
      const next = await api<WeatherView>('/weather/place', {
        method: 'PUT',
        body: { place },
      });
      keepWeather(user.householdId, next);
      setFound(null);
      setQuery('');
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const place = view?.place ?? null;

  return (
    <Card>
      <CardContent>
        <Typography variant="h3" component="h2">
          Weather
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Some phrases follow the weather where you live. Sage checks the
          forecast about every half hour with Open-Meteo, sharing only the town
          chosen here.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}

        {place ? (
          <Stack spacing={0.5} sx={{ mt: 2 }}>
            <Typography>
              {place.name}
              {place.detail ? `, ${place.detail}` : ''}
            </Typography>
            {view && (
              <Typography variant="body2" color="text.secondary">
                {nowLine(view)}
              </Typography>
            )}
          </Stack>
        ) : (
          <Typography sx={{ mt: 2 }} color="text.secondary">
            {editor
              ? 'No town chosen yet, so weather phrases stay quiet.'
              : 'No town chosen yet. A Manager can choose one here.'}
          </Typography>
        )}

        {editor && (
          <Stack spacing={1.5} sx={{ mt: 2 }}>
            <Stack
              component="form"
              direction="row"
              spacing={1}
              onSubmit={search}
              sx={{ alignItems: 'flex-start' }}
            >
              <TextField
                label={place ? 'Change town' : 'Town or postcode'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                size="small"
                fullWidth
                slotProps={{ htmlInput: { maxLength: 120 } }}
              />
              <Button
                type="submit"
                variant="outlined"
                disabled={busy || query.trim().length < 2}
              >
                Find
              </Button>
            </Stack>
            {found &&
              (found.length ? (
                <List dense disablePadding aria-label="Matching towns">
                  {found.map((p) => (
                    <ListItemButton
                      key={`${p.latitude},${p.longitude}`}
                      disabled={busy}
                      onClick={() => void choose(p)}
                      sx={{ borderRadius: '12px' }}
                    >
                      <ListItemText primary={p.name} secondary={p.detail} />
                    </ListItemButton>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  No towns by that name. Try a nearby city.
                </Typography>
              ))}
            {place && (
              <Button
                color="inherit"
                disabled={busy}
                onClick={() => void choose(null)}
                sx={{ alignSelf: 'flex-start', color: 'text.secondary' }}
              >
                Stop using weather
              </Button>
            )}
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
