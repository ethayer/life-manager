import { Stack, Typography } from '@mui/material';
import { LeafIcon } from '@phosphor-icons/react';
import { sage } from '../theme/tokens';

/** One quiet kind line, for under a title or above a list. */
export function KindLine({ children }: { children: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <LeafIcon size={18} weight="duotone" color={sage.creamText} />
      <Typography
        sx={{
          fontFamily: (t) => t.typography.h1.fontFamily,
          color: 'text.secondary',
          textWrap: 'pretty',
        }}
      >
        {children}
      </Typography>
    </Stack>
  );
}
