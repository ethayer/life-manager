# Sage (Life Manager)

A calm task manager. The design brief is in [plans/application.plan.md](plans/application.plan.md), the design system in [plans/stitch/DESIGN.md](plans/stitch/DESIGN.md).

## Layout

| Path | What it is |
| --- | --- |
| `apps/api` | NestJS API: TypeORM + SQLite (better-sqlite3), Server-Sent Events at `/api/events` |
| `apps/web` | React + Vite installable PWA: MUI themed toward Material 3, Phosphor icons, Newsreader + Inter |
| `packages/shared` | Types and vocabulary used by both (task status, priority, repeat modes, SSE events) |
| `data/` | Local database and attachments in development (git-ignored) |

All API routes live under `/api`. In production the API also serves the built web app, so there is one origin and one container.

## Development

Needs Node 24.

```bash
npm install
npm run dev
```

The app is at http://localhost:5310; Vite passes `/api` through to the API on port 4310. The database is created at `data/db/sage.sqlite` and attachments go in `data/attachments`.

Other scripts: `npm run build`, `npm run lint`, `npm test`, `npm run test:e2e -w @sage/api`.

### Database migrations

The schema changes only through migrations (no auto-sync), and pending migrations run when the API starts.

```bash
npm run migration:generate -- src/database/migrations/AddTasks
```

`migration:run`, `migration:revert` and `migration:show` are in `apps/api`.

## Docker (home server)

```bash
cp .env.example .env
docker compose up -d --build
```

The container listens on `SAGE_PORT` (3000 by default). Point Nginx Proxy Manager at it with a Let's Encrypt certificate, since installing the PWA needs HTTPS. Turn off buffering for `/api/events` if live updates stall.

Two volumes, both safe to copy while the app runs:

- `SAGE_DB_DIR` → `/data/db` (SQLite in WAL mode; keep it on the SSD)
- `SAGE_ATTACHMENTS_DIR` → `/data/attachments` (can live on a large HDD)

The container runs as `PUID:PGID`, which must own both host folders.
