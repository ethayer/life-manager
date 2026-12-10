import { Typography, type SxProps, type Theme } from '@mui/material';
import type { ReactNode } from 'react';
import { desktopTypeOverrides } from '../theme';
import { TitleMark } from './TitleMark';

/**
 * Every page's title, one size everywhere. On phones it starts with the Sage
 * mark, unless the row already has its own icon or back button on the left.
 */
export function PageTitle({
  children,
  mark = true,
  sx,
}: {
  children: ReactNode;
  mark?: boolean;
  sx?: SxProps<Theme>;
}) {
  return (
    <Typography
      variant="h2"
      component="h1"
      sx={[
        { fontSize: desktopTypeOverrides.pageTitle },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {mark && <TitleMark />}
      {children}
    </Typography>
  );
}
