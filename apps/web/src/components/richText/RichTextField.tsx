import { Box, type SxProps, type Theme, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { asRichText } from '@sage/shared';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { toolbarSx } from './toolbarSx';

// The editor is large, so it loads the first time a note is shown.
const RichTextEditor = lazy(() => import('./RichTextEditor'));

/** Just the words, for the moment before the editor arrives. */
function textOf(html: string) {
  return (
    new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''
  );
}

/**
 * A rich text field that saves when you leave it, like the rest of Sage.
 * While you're writing, changes from other devices wait until you're done.
 */
export function RichTextField({
  value,
  onSave,
  placeholder,
  label,
  sx,
  minLines = 4,
  simple,
}: {
  /** Stored HTML (older notes may be plain text), or null. */
  value: string | null;
  /** Called on leaving the field when it changed; null when emptied. */
  onSave: (html: string | null) => void;
  placeholder: string;
  label: string;
  sx?: SxProps<Theme>;
  /** Room for this many lines before it grows. */
  minLines?: number;
  /** Emphasis only (bold, italic, underline, strikethrough), no lists or links. */
  simple?: boolean;
}) {
  const stored = asRichText(value);
  const [draft, setDraft] = useState(stored);
  const [seen, setSeen] = useState(stored);
  const [editing, setEditing] = useState(false);
  // Another device changed it: show theirs, unless you're mid-sentence.
  if (stored !== seen && !editing) {
    setSeen(stored);
    setDraft(stored);
  }
  // The editor keeps the handlers it started with, so they read refs.
  const latest = useRef({ draft, seen, onSave });
  useEffect(() => {
    latest.current = { draft, seen, onSave };
  });
  const save = useCallback(() => {
    setEditing(false);
    const { draft, seen, onSave } = latest.current;
    if (draft === seen) return;
    onSave(textOf(draft).trim() ? draft : null);
  }, []);
  const contentSx = {
    px: 1.5,
    py: 1.25,
    minHeight: `calc(${minLines} * 1lh)`,
    boxSizing: 'content-box',
  } as const;
  return (
    <Box
      sx={[
        (theme) => ({
          border: 1,
          borderColor: alpha(theme.palette.text.primary, 0.23),
          borderRadius: 1,
          bgcolor: 'background.paper',
          transition: 'border-color 150ms, box-shadow 150ms',
          '&:hover': { borderColor: alpha(theme.palette.text.primary, 0.4) },
          '&:focus-within': {
            borderColor: 'primary.main',
            boxShadow: `0 0 0 1px ${theme.palette.primary.main}`,
          },
          // The toolbar rests quietly until you're writing.
          '& .sage-rich-toolbar': { opacity: 0.5, transition: 'opacity 150ms' },
          '&:focus-within .sage-rich-toolbar': { opacity: 1 },
          '& .mce-content-body': { ...contentSx, cursor: 'text' },
          '& .mce-content-body > :first-child': { mt: 0 },
          '& .mce-content-body > :last-child': { mb: 0 },
          '& p': { my: 0.75 },
          '& ul, & ol': { my: 0.75, pl: 3 },
          '& li': { my: 0.25 },
          '& a': { color: 'primary.dark', textUnderlineOffset: '2px' },
        }),
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Suspense
        fallback={
          <>
            <Box className="sage-rich-toolbar" sx={toolbarSx} />
            <Typography
              sx={{
                ...contentSx,
                font: 'inherit',
                color: stored ? 'inherit' : 'text.disabled',
                whiteSpace: 'pre-line',
              }}
            >
              {textOf(stored) || placeholder}
            </Typography>
          </>
        }
      >
        <RichTextEditor
          value={draft}
          onChange={setDraft}
          onFocus={() => setEditing(true)}
          onBlur={save}
          placeholder={placeholder}
          label={label}
          simple={simple}
        />
      </Suspense>
    </Box>
  );
}
