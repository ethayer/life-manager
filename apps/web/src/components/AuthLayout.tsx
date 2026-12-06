import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';

/** Centered card for setup and sign-in, with the Sage mark. */
export function AuthLayout({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <Box
      component="main"
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        placeItems: 'center',
        px: 2,
        py: 4,
      }}
    >
      <Stack spacing={3} sx={{ width: '100%', maxWidth: 420 }}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Box
            component="img"
            src="/favicon.svg"
            alt=""
            sx={{ width: 40, height: 40 }}
          />
          <Typography variant="h2" component="p">
            Sage
          </Typography>
        </Stack>
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Stack spacing={1} sx={{ mb: 3 }}>
              <Typography variant="h3" component="h1">
                {title}
              </Typography>
              {intro && <Typography color="text.secondary">{intro}</Typography>}
            </Stack>
            {children}
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
