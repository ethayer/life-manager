import { asRichText } from '@sage/shared';
import sanitizeHtml from 'sanitize-html';

/**
 * The tags the notes editors can make. Anything else, including every
 * style, class and script, is dropped; pasted content keeps its text.
 */
const FULL: sanitizeHtml.IOptions = {
  allowedTags: ['p', 'br', 'strong', 'em', 'u', 's', 'ul', 'ol', 'li', 'a'],
  allowedAttributes: { a: ['href', 'target', 'rel'] },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  transformTags: {
    b: 'strong',
    i: 'em',
    strike: 's',
    del: 's',
    div: 'p',
    h1: 'p',
    h2: 'p',
    h3: 'p',
    h4: 'p',
    h5: 'p',
    h6: 'p',
    a: (tagName, attribs) => ({
      tagName,
      attribs: {
        ...attribs,
        target: '_blank',
        rel: 'noopener noreferrer',
      },
    }),
  },
};

/**
 * A category description: emphasis only (bold, italic, underline and
 * strikethrough). Lists become lines; links keep their words.
 */
const SIMPLE: sanitizeHtml.IOptions = {
  allowedTags: ['p', 'br', 'strong', 'em', 'u', 's'],
  allowedAttributes: {},
  transformTags: {
    b: 'strong',
    i: 'em',
    strike: 's',
    del: 's',
    div: 'p',
    li: 'p',
    h1: 'p',
    h2: 'p',
    h3: 'p',
    h4: 'p',
    h5: 'p',
    h6: 'p',
  },
};

/** Notes take the full set; a description takes emphasis only. */
export type RichTextKind = 'full' | 'simple';

/**
 * Cleans rich text from a device before it is stored. Returns null when
 * nothing is left to read, so an emptied editor clears the field.
 */
export function cleanRichText(
  value: string | null | undefined,
  kind: RichTextKind = 'full',
) {
  if (value == null) return null;
  const html = sanitizeHtml(
    asRichText(value),
    kind === 'simple' ? SIMPLE : FULL,
  ).trim();
  const text = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;|\u00a0/g, ' ')
    .trim();
  return text ? html : null;
}
