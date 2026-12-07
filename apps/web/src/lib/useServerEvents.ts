import type { ServerEvent } from '@sage/shared';
import { useEffect, useState } from 'react';

export type ConnectionState = 'connecting' | 'live' | 'offline';

const TYPES = ['hello', 'ping', 'changed', 'sync'] as const;
const FIRST_RETRY_MS = 2_000;
const LONGEST_RETRY_MS = 60_000;

/**
 * Listens to the API's Server-Sent Events stream. EventSource retries a
 * dropped connection itself, but gives up for good when the server answers
 * with an error (as a proxy does while the API restarts), so this opens a
 * new one after a growing pause, and at once when the device comes online.
 */
export function useServerEvents(onEvent?: (event: ServerEvent) => void) {
  const [state, setState] = useState<ConnectionState>('connecting');

  useEffect(() => {
    let source: EventSource | null = null;
    let timer: number | undefined;
    let wait = FIRST_RETRY_MS;
    let stopped = false;

    const handle = (msg: MessageEvent<string>) => {
      setState('live');
      wait = FIRST_RETRY_MS;
      onEvent?.(JSON.parse(msg.data) as ServerEvent);
    };

    const open = () => {
      window.clearTimeout(timer);
      source?.close();
      source = new EventSource('/api/events');
      source.onopen = () => setState('live');
      source.onerror = () => {
        setState(navigator.onLine ? 'connecting' : 'offline');
        if (source?.readyState === EventSource.CLOSED && !stopped) {
          timer = window.setTimeout(open, wait);
          wait = Math.min(wait * 2, LONGEST_RETRY_MS);
        }
      };
      for (const type of TYPES) source.addEventListener(type, handle);
    };

    const online = () => {
      wait = FIRST_RETRY_MS;
      if (source?.readyState !== EventSource.OPEN) open();
    };

    open();
    window.addEventListener('online', online);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.removeEventListener('online', online);
      source?.close();
    };
  }, [onEvent]);

  return state;
}
