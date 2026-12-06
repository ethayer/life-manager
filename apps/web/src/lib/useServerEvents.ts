import type { ServerEvent } from '@sage/shared';
import { useEffect, useState } from 'react';

export type ConnectionState = 'connecting' | 'live' | 'offline';

/**
 * Listens to the API's Server-Sent Events stream.
 * EventSource reconnects on its own after a drop.
 */
export function useServerEvents(onEvent?: (event: ServerEvent) => void) {
  const [state, setState] = useState<ConnectionState>('connecting');

  useEffect(() => {
    const source = new EventSource('/api/events');
    const handle = (msg: MessageEvent<string>) => {
      setState('live');
      onEvent?.(JSON.parse(msg.data) as ServerEvent);
    };
    source.onopen = () => setState('live');
    source.onerror = () =>
      setState(navigator.onLine ? 'connecting' : 'offline');
    for (const type of ['hello', 'ping', 'changed'] as const) {
      source.addEventListener(type, handle);
    }
    return () => source.close();
  }, [onEvent]);

  return state;
}
