import type { AppConfig } from '@sage/shared';
import { useEffect, useState } from 'react';
import { api } from './api';

let cached: Promise<AppConfig> | null = null;

/** Server facts the app needs before sign-in, fetched once. */
export function useAppConfig(): AppConfig | null {
  const [config, setConfig] = useState<AppConfig | null>(null);
  useEffect(() => {
    let current = true;
    cached ??= api<AppConfig>('/config').catch((err: unknown) => {
      cached = null;
      throw err;
    });
    cached.then((c) => current && setConfig(c)).catch(() => undefined);
    return () => {
      current = false;
    };
  }, []);
  return config;
}
