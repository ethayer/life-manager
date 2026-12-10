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

## First run, sign-in and roles

On a server with no users, the app shows a setup screen. It asks for the one-time setup code, which is `SETUP_CODE` from `.env`, or printed in the log (`docker compose logs sage`) when that's empty. Setup creates the first household and its admin, copies in the default categories and affirmations, and signs you in. After that, setup is closed for good. Sign-up is by invitation only.

Everyone after that joins by invitation (Settings → People). A Manager can invite someone into their household as a Member or Manager; an Admin can also invite a new household, which the person who joins then manages. Each invitation is a link to copy and send, at `/invite/<token>`. It works once, lasts 7 days, can be withdrawn, and only its hash is stored.

Roles show as one list but come from two layers (`packages/shared/src/roles.ts`):

| Role | Where it lives | Can do |
| --- | --- | --- |
| Admin | `users.server_role` | Server settings, all households, and read any household's data |
| Manager | `users.household_role` | Household settings and members, plus their own work |
| Member | `users.household_role` | Their own tasks, goals, lists and settings |

An admin also has a household role, usually Manager of their own household. Every API route needs a session unless it's marked `@Public()`, and `@Requires(Permission.X)` checks permissions. Sessions are an httpOnly `sage_session` cookie that lasts a year; only a hash of the token is stored.

## Two-factor sign-in

Everyone signs in with two different things. The first step is the password or an email sign-in link; the second is a 6-digit code from an authenticator app, a code sent by email (after a password only), the password (after an email link), or a one-time recovery code. Someone with no second way (email is off and no authenticator) sets up an authenticator during sign-in. A password reset by email still asks for the authenticator if there is one.

Settings → Security sets up or moves the authenticator and makes new recovery codes. Sensitive changes ask for a fresh code first ("Confirm it's you", good for 10 minutes on that device). A Manager can reset the two-factor of people in their household (an Admin, anyone's) for a lost phone, after confirming it's them; the person gets an email saying so.

Authenticator keys are encrypted (AES-256-GCM) with `SECRET_KEY` from the Docker env, or a `secret.key` file made once next to the database. Back up that file with the database: without it, everyone has to set up their authenticator again. Recovery codes and email codes are stored only as hashes.

## Passkeys

A passkey signs someone in on its own: the device checks their face, fingerprint or PIN, so it counts as both steps. The sign-in screen has **Sign in with a passkey**, and browsers that support it also offer saved passkeys in the email field. After a password, a passkey can also be the second step, and it can answer "Confirm it's you".

Passkeys are added, renamed and removed in Settings → Security (adding and removing ask to confirm it's you), and Today offers to add one on devices that can make one. A two-factor reset by a manager or admin also removes the person's passkeys.

Passkeys belong to one site name, taken from `PUBLIC_URL` (sage.thayer.io); keep that address when moving servers and they keep working. Without `PUBLIC_URL` they work on localhost (dev and a local Docker run). Built with SimpleWebAuthn; tests use a software authenticator (`apps/api/test/soft-authenticator.ts`).

## Email

Email is set in the Docker env (`docker-compose.yml`), not in the app: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD` and `MAIL_FROM`, plus `PUBLIC_URL`, which links in emails are built from. Email stays off until both `SMTP_HOST` and `PUBLIC_URL` are set; restart the container after changing them. An admin can check it with **Send a test email** in Settings.

With email on, the sign-in screen offers **Email me a sign-in link** (works once, 15 minutes) and **Forgot password?** (works once, an hour; resetting signs out every other session), and invitations can be emailed. Email links carry their token after `#`, so it never reaches a server log, and requests never reveal whether an account exists.

## Docker

The repo carries `docker-compose.example.yml`; each machine keeps its own `docker-compose.yml`, which git ignores.

```bash
cp docker-compose.example.yml docker-compose.yml
docker compose up -d --build
```

The app is at http://localhost:3001. For first-run setup, get the code with `docker compose logs sage` (or set `SETUP_CODE` in your compose file). Docker and `npm run dev` share `data/`, so run one at a time.

### Live reload in Docker

To work on the code without rebuilding the image for every change:

```bash
docker compose stop; docker compose -f docker-compose.dev.yml up
```

The app is at http://localhost:3002. Vite reloads the web app as you save, and Nest restarts the API when its code changes. The source is mounted into the container and its Linux `node_modules` live in Docker volumes, so the Mac's own `node_modules` are never used. Dependencies install on the first start and again whenever `package-lock.json` changes. It shares `data/` with the regular container, so the two don't run at once (hence the `stop` first). Email settings come from a git-ignored `.env` file (`SMTP_HOST=...`, `SMTP_PASSWORD=...`); without it, email stays off. Ctrl+C stops it; `docker compose -f docker-compose.dev.yml down -v` also removes its dependency volumes.

On the home server, point Nginx Proxy Manager at the host port with a Let's Encrypt certificate, since installing the PWA needs HTTPS. Turn off buffering for `/api/events` if live updates stall.

Two volumes, both safe to copy while the app runs:

- `/data/db`: SQLite in WAL mode; keep it on the SSD
- `/data/attachments`: can live on a large HDD

The container runs as the `node` user (uid 1000), which needs write access to both host folders on Linux.
