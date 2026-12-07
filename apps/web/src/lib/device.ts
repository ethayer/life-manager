import type { SessionUser } from '@sage/shared';
import { createContext, useContext, useEffect, useState } from 'react';
import type { SageDb } from './db';
import type { SyncEngine } from './sync';
import type { ConnectionState } from './useServerEvents';

export interface DeviceData {
  db: SageDb;
  engine: SyncEngine;
  user: SessionUser;
  connection: ConnectionState;
}

export const DeviceDataContext = createContext<DeviceData | null>(null);

/** This device's task database and its sync, for signed-in screens. */
export function useDevice(): DeviceData {
  const ctx = useContext(DeviceDataContext);
  if (!ctx) throw new Error('useDevice needs a DeviceDataProvider');
  return ctx;
}

/** The time, refreshed each minute, so holds come back on their own. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}
