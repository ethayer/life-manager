/**
 * Archived things (deletedAt set) stay in the Archive this long, where they
 * can be restored. After that they are removed: kept in the database
 * (coldStoredAt) but no longer shown anywhere.
 */
export const ARCHIVE_DAYS = 30;

const DAY = 86_400_000;

/** When something archived at `deletedAt` leaves the Archive for good. */
export function archiveEndsAt(deletedAt: string | Date): Date {
  return new Date(new Date(deletedAt).getTime() + ARCHIVE_DAYS * DAY);
}

/** Whole days left before it's removed; 0 on its last day. */
export function archiveDaysLeft(
  deletedAt: string | Date,
  now = new Date(),
): number {
  return Math.max(
    0,
    Math.floor((archiveEndsAt(deletedAt).getTime() - now.getTime()) / DAY),
  );
}

/** Still in the Archive (archived, and not yet past its 30 days). */
export const inArchive = (
  row: { deletedAt: string | null },
  now = new Date(),
) => !!row.deletedAt && archiveEndsAt(row.deletedAt) > now;
