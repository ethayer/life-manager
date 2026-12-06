/**
 * Column types that differ between SQLite and Postgres live here,
 * so a later move to Postgres changes one file.
 */
export const TIMESTAMP = 'datetime' as const;

/** Calendar date with no time zone, stored as `YYYY-MM-DD`. */
export const DATE = 'date' as const;

/** Editor documents (notes, messages) stored as JSON text. */
export const JSON_TEXT = 'simple-json' as const;
