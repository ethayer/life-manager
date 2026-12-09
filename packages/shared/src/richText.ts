const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Notes written before the editor were plain text: one paragraph a line. */
export function plainTextToHtml(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => (line.trim() ? `<p>${escape(line)}</p>` : '<p></p>'))
    .join('');
}

/** Rich text fields hold HTML; older notes may still be plain text. */
export function asRichText(value: string | null | undefined): string {
  if (!value) return '';
  return /^\s*</.test(value) ? value : plainTextToHtml(value);
}
