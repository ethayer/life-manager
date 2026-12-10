import { Box, useTheme } from '@mui/material';

/**
 * The Sage leaf mark, set inline just before a page title on phones.
 * It scales with the title's text and hides from tablet width up, where the
 * sidebar or rail already carries the brand.
 */
export function TitleMark() {
  const theme = useTheme();
  const src =
    theme.palette.mode === 'dark' ? '/sage-mark-white.svg' : '/favicon.svg';
  return (
    <Box
      component="img"
      src={src}
      alt=""
      aria-hidden
      sx={{
        display: { xs: 'inline-block', sm: 'none' },
        height: '0.85em',
        width: 'auto',
        verticalAlign: '-0.08em',
        mr: '0.4em',
        opacity: 0.9,
      }}
    />
  );
}
