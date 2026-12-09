import { asRichText } from '@sage/shared';
import sanitizeHtml from 'sanitize-html';

/**
 * The tags the notes and description editors can make. Anything else,
 * including every style, class and script, is dropped; pasted content
 * keeps its text.
 */
const OPTIONS: sanitizeHtml.IOptions = {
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
 * Cleans rich text from a device before it is stored. Returns null when
 * nothing is left to read, so an emptied editor clears the field.
 */
export function cleanRichText(value: string | null | undefined) {
  if (value == null) return null;
  const html = sanitizeHtml(asRichText(value), OPTIONS).trim();
  const text = sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;|\u00a0/g, ' ')
    .trim();
  return text ? html : null;
}
