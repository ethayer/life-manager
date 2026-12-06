import { Injectable } from '@nestjs/common';
import type { ServerEvent } from '@sage/shared';
import { Subject } from 'rxjs';

/**
 * In-process event bus for Server-Sent Events.
 * Later this filters by household and user so nobody sees another's changes.
 */
@Injectable()
export class EventsService {
  private readonly events$ = new Subject<ServerEvent>();

  publish(event: ServerEvent): void {
    this.events$.next(event);
  }

  stream() {
    return this.events$.asObservable();
  }
}
