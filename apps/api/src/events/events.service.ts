import { Injectable } from '@nestjs/common';
import type { ServerEvent } from '@sage/shared';
import { filter, map, Subject } from 'rxjs';

/**
 * In-process event bus for Server-Sent Events.
 * Events go to one household, so nobody hears about another's changes.
 */
@Injectable()
export class EventsService {
  private readonly events$ = new Subject<{
    event: ServerEvent;
    householdId: string | null;
  }>();

  /** Sends to one household, or everyone when householdId is null. */
  publish(event: ServerEvent, householdId: string | null = null): void {
    this.events$.next({ event, householdId });
  }

  /** What one household's members should hear. */
  stream(householdId: string) {
    return this.events$.pipe(
      filter((e) => e.householdId === null || e.householdId === householdId),
      map((e) => e.event),
    );
  }
}
