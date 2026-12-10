import { Box, type SxProps, type Theme } from '@mui/material';
import { asRichText } from '@sage/shared';

/**
 * Rich text to read, not edit: a description or notes as written, with
 * their emphasis, lists and links. Nothing shows when it's empty.
 */
export function RichTextView({
  value,
  sx,
}: {
  /** Stored HTML (sanitized by the editor and the server), or null. */
  value: string | null | undefined;
  sx?: SxProps<Theme>;
}) {
  const html = asRichText(value);
  if (!html.trim()) return null;
  return (
    <Box
      sx={[
        {
          overflowWrap: 'anywhere',
          '& > :first-of-type': { mt: 0 },
          '& > :last-child': { mb: 0 },
          '& p': { my: 0.75 },
          '& ul, & ol': { my: 0.75, pl: 3 },
          '& li': { my: 0.25 },
          '& a': { color: 'primary.dark', textUnderlineOffset: '2px' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
