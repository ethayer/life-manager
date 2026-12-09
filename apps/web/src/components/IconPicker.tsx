import {
  Box,
  Button,
  ButtonBase,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useDeferredValue, useMemo, useState } from 'react';
import { CATEGORY_ICONS } from '../lib/categoryIcons';
import { categoryLook } from '../lib/categoryLook';
import { iconWords, searchIcons, useIconTags } from '../lib/iconLibrary';
import { CategoryIcon } from './CategoryIcon';

/** How many matches to draw at once; typing more narrows them. */
const SHOWN = 60;

const tileSx = (on: boolean) =>
  ({
    bgcolor: on ? categoryLook.tint : 'transparent',
    outline: on ? 2 : 0,
    outlineColor: categoryLook.text,
    '@media (hover: hover)': { '&:hover': { bgcolor: categoryLook.tint } },
  }) as const;

/**
 * Choose a category's icon: our picks first, and a search through every
 * Phosphor icon, by name or by what it shows ("dog"). Icons show in the
 * weight you picked in Settings.
 */
export function IconPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (name: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [wanted, setWanted] = useState(false);
  const deferred = useDeferredValue(query.trim());
  const { tags, failed, retry } = useIconTags(wanted || !!query);
  const matches = useMemo(
    () => (tags && deferred ? searchIcons(tags, deferred) : []),
    [tags, deferred],
  );

  const picks = CATEGORY_ICONS.includes(value)
    ? CATEGORY_ICONS
    : [value, ...CATEGORY_ICONS];
  const searching = !!deferred;
  const names = searching ? matches.slice(0, SHOWN) : picks;

  return (
    <Stack spacing={1.5}>
      <TextField
        size="small"
        placeholder="Search all icons"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setWanted(true)}
        // Enter searches; it doesn't submit the editor around it.
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault();
        }}
        slotProps={{
          htmlInput: { 'aria-label': 'Search icons' },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <MagnifyingGlassIcon size={18} />
              </InputAdornment>
            ),
          },
        }}
        fullWidth
      />
      {searching && failed && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            The full icon set couldn’t load just now.
          </Typography>
          <Button size="small" onClick={retry}>
            Try again
          </Button>
        </Stack>
      )}
      {searching && !failed && !tags && (
        <Typography variant="body2" color="text.secondary">
          Finding icons…
        </Typography>
      )}
      {searching && tags && matches.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          No icons match “{deferred}”. Try a simpler word.
        </Typography>
      )}
      <Box
        role="radiogroup"
        aria-label="Icon"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))',
          gap: 1,
        }}
      >
        {names.map((n) => {
          const on = n === value;
          return (
            <ButtonBase
              key={n}
              role="radio"
              aria-checked={on}
              aria-label={iconWords(n)}
              title={iconWords(n)}
              onClick={() => onChange(n)}
              sx={{ aspectRatio: '1', borderRadius: '50%', ...tileSx(on) }}
            >
              <CategoryIcon name={n} size={22} color={categoryLook.text} />
            </ButtonBase>
          );
        })}
      </Box>
      {searching && matches.length > SHOWN && (
        <Typography variant="body2" color="text.secondary">
          Showing {SHOWN} of {matches.length}. Add a word to narrow it down.
        </Typography>
      )}
    </Stack>
  );
}
