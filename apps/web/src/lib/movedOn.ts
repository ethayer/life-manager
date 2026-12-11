const MOVED_ON = 'sage.kindWords.movedOn';

/** Something went to Tomorrow or On Hold today, for "letting go" words. */
export function markMovedOn(date: string) {
  try {
    localStorage.setItem(MOVED_ON, date);
  } catch {
    // Private mode: the signal just stays off.
  }
}

export function movedOnToday(date: string) {
  try {
    return localStorage.getItem(MOVED_ON) === date;
  } catch {
    return false;
  }
}
