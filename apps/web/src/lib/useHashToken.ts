import { useState } from 'react';

/**
 * Email links carry their token after `#`, which browsers never send to a
 * server. Read it once, then clear it from the address bar.
 */
export function useHashToken(): string {
  const [token] = useState(() => {
    const t = window.location.hash.slice(1);
    if (t) window.history.replaceState(null, '', window.location.pathname);
    return t;
  });
  return token;
}
