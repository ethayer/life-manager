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

### Code layout

Folders follow Photo Lab: one folder per domain, tests next to the code.

- `apps/api/src/<domain>/` holds that domain's entities, and later its module, service and controller (`tasks/`, `goals/`, `categories/`, `users/`…).
- `apps/api/src/database/` holds the data source, base entities, column types, naming strategy and migrations.
- `packages/shared/src/` holds the vocabulary, API schemas and pure logic used by both sides.
- `apps/web/src/` has `screens/`, `components/`, `lib/` and `theme/` (`tokens`, `components`, `index`).

### Database

Tables and columns are snake_case. Owned rows (categories, tags, goals, tasks, affirmations) extend `OwnedEntity`, which adds `householdId`, `ownerUserId` (empty = shared with the household), `version`, `deletedAt` (Archive) and `coldStoredAt`. Rows that hang off a task extend `HouseholdScopedEntity`.

The schema changes only through migrations (no auto-sync), and pending migrations run when the API starts. After changing an entity:

```bash
npm run migration:generate -w @sage/api -- src/database/migrations/AddSomething
```

Then add the new class to `apps/api/src/database/migrations/index.ts`. A test fails if a migration isn't listed there, or if the migrations and entities don't match.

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
