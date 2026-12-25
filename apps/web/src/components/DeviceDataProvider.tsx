import type { ServerEvent, SessionUser } from '@sage/shared';
import { type ReactNode, useCallback, useEffect, useMemo } from 'react';
import { SageDb } from '../lib/db';
import { DeviceDataContext } from '../lib/device';
import { SyncEngine } from '../lib/sync';
import { taskActions } from '../lib/taskActions';
import { useServerEvents } from '../lib/useServerEvents';

const EVERY_MS = 60_000;

/**
 * Opens this person's database on the device and keeps it in step with the
 * server: on start, when back online, when another device changes
 * something, when the app comes back to the front, and every minute.
 */
export function DeviceDataProvider({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const engine = useMemo(
    () => new SyncEngine(new SageDb(user.id), user.id, !!user.viewedBy),
    [user.id, user.viewedBy],
  );

  const onEvent = useCallback(
    (event: ServerEvent) => {
      if (event.type === 'sync') void engine.behind(event.cursor);
      // A fresh stream may have missed changes while it was away.
      if (event.type === 'hello') void engine.sync();
    },
    [engine],
  );
  const connection = useServerEvents(onEvent);

  // After each sync, steps on repeating tasks whose day has gone by start
  // fresh. Waiting for the sync means ticks from other devices count.
  useEffect(() => {
    const actions = taskActions(engine, user.timezone);
    const stop = engine.subscribe((state) => {
      if (state === 'idle') void actions.freshenSteps();
    });
    return () => void stop();
  }, [engine, user.timezone]);

  useEffect(() => {
    const kick = () => void engine.sync();
    const visible = () => document.visibilityState === 'visible' && kick();
    window.addEventListener('online', kick);
    document.addEventListener('visibilitychange', visible);
    const id = window.setInterval(kick, EVERY_MS);
    return () => {
      window.removeEventListener('online', kick);
      document.removeEventListener('visibilitychange', visible);
      window.clearInterval(id);
    };
  }, [engine]);

  return (
    <DeviceDataContext value={{ db: engine.db, engine, user, connection }}>
      {children}
    </DeviceDataContext>
  );
}
