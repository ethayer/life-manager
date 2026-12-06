import { Controller, type MessageEvent, Sse } from '@nestjs/common';
import type { ServerEvent } from '@sage/shared';
import { interval, map, merge, type Observable, of } from 'rxjs';
import { EventsService } from './events.service.js';

/** Keeps proxies (Nginx Proxy Manager) from closing an idle stream. */
const PING_MS = 25_000;

const now = () => new Date().toISOString();

@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Sse()
  stream(): Observable<MessageEvent> {
    const hello = of<ServerEvent>({ type: 'hello', serverTime: now() });
    const pings = interval(PING_MS).pipe(
      map((): ServerEvent => ({ type: 'ping', serverTime: now() })),
    );
    return merge(hello, pings, this.events.stream()).pipe(
      map((event) => ({ type: event.type, data: event })),
    );
  }
}
