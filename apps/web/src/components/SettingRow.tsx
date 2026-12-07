import { Box, Chip, Stack, Typography } from '@mui/material';
import { sage } from '../theme/tokens';
import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

/**
 * One setting: icon, name, a line about it, a status on the right, and
 * actions underneath. Every settings row is laid out the same way.
 */
export function SettingRow({
  icon: RowIcon,
  title,
  description,
  status,
  actions,
  children,
}: {
  icon: Icon;
  title: string;
  description: ReactNode;
  /** Shown as a chip; `on` tints it sage. */
  status?: { label: string; on?: boolean };
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
      <Box
        sx={{
          width: 40,
          height: 40,
          flexShrink: 0,
          borderRadius: 2.5,
          bgcolor: 'background.default',
          color: 'primary.main',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <RowIcon size={22} weight="duotone" />
      </Box>
      <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Typography variant="subtitle1">{title}</Typography>
          {status && (
            <Chip
              size="small"
              label={status.label}
              variant={status.on ? 'filled' : 'outlined'}
              // Deep sage with white text: the light sage fill read poorly.
              sx={
                status.on
                  ? {
                      bgcolor: sage.primaryText,
                      color: '#fff',
                      fontWeight: 600,
                    }
                  : undefined
              }
            />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {description}
        </Typography>
        {children}
        {actions && (
          <Stack
            direction="row"
            sx={{ gap: 1, flexWrap: 'wrap', ml: -1.5, mt: 0.5 }}
          >
            {actions}
          </Stack>
        )}
      </Stack>
    </Stack>
  );
}
