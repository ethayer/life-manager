import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { config } from '../config.js';
import { entities } from './entities.js';
import { migrations } from './migrations/index.js';
import { SnakeNamingStrategy } from './snake-naming.strategy.js';

if (config.databasePath !== ':memory:') {
  mkdirSync(dirname(config.databasePath), { recursive: true });
}

/**
 * One definition for the app and the TypeORM CLI.
 * Schema changes go through migrations only (no synchronize), so the same
 * migrations can move to Postgres later.
 */
export const dataSourceOptions: DataSourceOptions = {
  type: 'better-sqlite3',
  database: config.databasePath,
  // WAL lets the database file be copied for backups while the app runs.
  enableWAL: true,
  prepareDatabase: (db: { pragma: (sql: string) => unknown }) => {
    db.pragma('foreign_keys = ON');
    db.pragma('busy_timeout = 5000');
  },
  entities,
  migrations,
  namingStrategy: new SnakeNamingStrategy(),
  migrationsRun: true,
  synchronize: false,
  logging: ['error', 'warn', 'migration'],
};

export default new DataSource(dataSourceOptions);
