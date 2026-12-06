import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/** Repo root when running from source or dist (apps/api/{src,dist}). */
const repoRoot = resolve(import.meta.dirname, '../../..');

/**
 * Runtime settings, read once from the environment.
 * Defaults suit local development; Docker sets each one explicitly.
 */
export const config = {
  port: Number(process.env.PORT ?? 4310),
  /** SQLite file. Lives on its own mounted volume (fast SSD). */
  databasePath:
    process.env.DATABASE_PATH ?? resolve(repoRoot, 'data/db/sage.sqlite'),
  /** Attachment files. A separate mount so it can sit on a large HDD. */
  attachmentsDir:
    process.env.ATTACHMENTS_DIR ?? resolve(repoRoot, 'data/attachments'),
  /** Built web app, served by the API in production. */
  webDistDir: process.env.WEB_DIST_DIR ?? resolve(repoRoot, 'apps/web/dist'),
  version: process.env.APP_VERSION ?? 'dev',
  /** One-time code for first-run setup. If unset, one is printed to the log. */
  setupCode: process.env.SETUP_CODE?.trim() || null,
};

export const hasWebBuild = () =>
  existsSync(resolve(config.webDistDir, 'index.html'));
