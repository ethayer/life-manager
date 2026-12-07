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
  /**
   * Encrypts authenticator secrets. If unset, a key file is made once next
   * to the database (keep it with your backups).
   */
  secretKey: process.env.SECRET_KEY?.trim() || null,
  /** One-time code for first-run setup. If unset, one is printed to the log. */
  setupCode: process.env.SETUP_CODE?.trim() || null,
  /**
   * The address people use, such as https://sage.thayer.io. Links in emails
   * are built from it (never from the request's Host header).
   */
  publicUrl: process.env.PUBLIC_URL?.trim().replace(/\/+$/, '') || null,
  /**
   * Passkeys belong to one site name. With PUBLIC_URL set, it's that host;
   * otherwise localhost, for development and a local Docker run.
   */
  webauthn: webauthnFromEnv(),
  /** Outgoing email. Email features stay off until SMTP_HOST and PUBLIC_URL are set. */
  smtp: smtpFromEnv(),
};

function webauthnFromEnv() {
  const publicUrl = process.env.PUBLIC_URL?.trim().replace(/\/+$/, '');
  if (publicUrl) {
    const url = new URL(publicUrl);
    return { rpId: url.hostname, origins: [url.origin] };
  }
  return {
    rpId: 'localhost',
    origins: ['4310', '5310', '3001'].map((p) => `http://localhost:${p}`),
  };
}

function smtpFromEnv() {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) return null;
  const port = Number(process.env.SMTP_PORT ?? 587);
  return {
    host,
    port,
    /** true = TLS from the start (port 465); false = STARTTLS when offered. */
    secure: (process.env.SMTP_SECURE ?? String(port === 465)) === 'true',
    user: process.env.SMTP_USER?.trim() || null,
    password: process.env.SMTP_PASSWORD ?? null,
    from: process.env.MAIL_FROM?.trim() || `Sage <no-reply@${host}>`,
  };
}

export const hasWebBuild = () =>
  existsSync(resolve(config.webDistDir, 'index.html'));
