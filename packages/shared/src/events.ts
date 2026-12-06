/**
 * Server-Sent Events sent from the API to the app.
 * Changes travel the other way as normal API requests.
 */

export interface HelloEvent {
  type: 'hello';
  serverTime: string;
}

export interface PingEvent {
  type: 'ping';
  serverTime: string;
}

/** Sent when an entity changes; the app refetches when its version is newer. */
export interface ChangedEvent {
  type: 'changed';
  entity: string;
  id: string;
  version: number;
}

export type ServerEvent = HelloEvent | PingEvent | ChangedEvent;
