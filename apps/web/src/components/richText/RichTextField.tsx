import { Box, type SxProps, type Theme, Typography } from '@mui/material';
import { asRichText } from '@sage/shared';
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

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
}: {
  /** Stored HTML (older notes may be plain text), or null. */
  value: string | null;
  /** Called on leaving the field when it changed; null when emptied. */
  onSave: (html: string | null) => void;
  placeholder: string;
  label: string;
  sx?: SxProps<Theme>;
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
  return (
    <Box
      sx={[
        {
          '& .mce-content-body': { cursor: 'text' },
          '& .mce-content-body > :first-child': { mt: 0 },
          '& .mce-content-body > :last-child': { mb: 0 },
          '& p': { my: 0.75 },
          '& ul, & ol': { my: 0.75, pl: 3 },
          '& li': { my: 0.25 },
          '& a': { color: 'primary.dark', textUnderlineOffset: '2px' },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      <Suspense
        fallback={
          <Typography
            sx={{
              font: 'inherit',
              color: stored ? 'inherit' : 'text.disabled',
              whiteSpace: 'pre-line',
            }}
          >
            {textOf(stored) || placeholder}
          </Typography>
        }
      >
        <RichTextEditor
          value={draft}
          onChange={setDraft}
          onFocus={() => setEditing(true)}
          onBlur={save}
          placeholder={placeholder}
          label={label}
        />
      </Suspense>
    </Box>
  );
}
