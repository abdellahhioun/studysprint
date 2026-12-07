# AGENTS.md

StudySprint is a small study planner: a React + TypeScript + Vite frontend and a
Node/Express API backed by SQLite.

## Layout

```
studysprint/
  client/            React 19 + Vite + TypeScript SPA
    src/api.ts       typed fetch wrapper around /api
    src/pages/       TasksPage
    src/components/  TaskItem, StatusBadge
    src/lib/dates.ts calendar-day helpers (todayIso, formatDueDate)
  server/            Express 5 API (ESM, TypeScript)
    src/app.ts       express app factory, mounted on /api
    src/routes/      HTTP layer: query/body parsing, status codes
    src/services/    business rules (validation, status, Open-Meteo client)
    src/db/          connection + migrations + SQL repository
    src/httpError.ts HttpError + JSON error middleware
    tests/           Vitest + Supertest API tests
```

## API

All routes are under `/api` and speak camelCase JSON.

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/api/health` | – | `{ status: "ok" }` |
| GET | `/api/weather` | – | `{ weather }` for Marseille, proxied from Open-Meteo |
| GET | `/api/tasks` | – | `{ tasks: Task[] }`, filters `?done=true\|false`, `?subject=` |
| POST | `/api/tasks` | `{ title, subject, dueDate? }` | `201 { task }` |
| GET | `/api/tasks/:id` | – | `{ task }` |
| PATCH | `/api/tasks/:id` | any subset of `{ title, subject, dueDate, done }` | `{ task }` |
| DELETE | `/api/tasks/:id` | – | `204` |

A task is `{ id, title, subject, dueDate, done, status, createdAt, updatedAt }`.
`status` is derived per request: `overdue | today | upcoming | done | none`.
Errors are `{ error: string }` with `400`, `404` or `500`.

## Commands

Run everything from the repo root.

| Task | Command |
| --- | --- |
| Install | `npm install` |
| Run API + web together | `npm run dev` |
| Run API only (`:3001`) | `npm run dev:api` |
| Run web only (`:5173`) | `npm run dev:web` |
| All tests | `npm test` |
| API tests only | `npm run test --workspace server` |
| Web tests only | `npm run test --workspace client` |
| Watch API tests | `npm run test:watch --workspace server` |
| Typecheck | `npm run typecheck` |
| Production build | `npm run build` |
| Lint (web) | `npm run lint --workspace client` |

The Vite dev server proxies `/api` to `http://localhost:3001`, so the frontend
always calls relative `/api/...` paths.

## Database

SQLite file: `server/data/studysprint.db` (git-ignored). Override with the
`DATABASE_FILE` env var; tests use `:memory:`.

Schema changes go in the `MIGRATIONS` array in `server/src/db.ts` — append a new
string, never edit an existing one. `PRAGMA user_version` records the applied
count, so an existing database file upgrades itself on boot.

## Testing rules

- Server tests use Vitest + Supertest against `createApp(createDatabase(':memory:'))`.
  Never hit the real database file, never bind a port.
- Client tests use Vitest + Testing Library in jsdom. Mock `fetch`; no network.
- A feature is not done until `npm test` is green.

## Conventions

- API JSON is camelCase on the wire, snake_case in SQL.
- Dates that represent a calendar day (e.g. a due date) are stored and sent as
  `YYYY-MM-DD` strings, never as a UTC timestamp. Compare calendar days, not
  instants — see `server/src/tasks.ts` and `client/src/lib/dates.ts`.
- Server tests pin `TZ=Europe/Paris` (see the `test` script) because status
  depends on the local calendar day.
- Errors return `{ "error": "message" }` with 400 (bad input) or 404 (missing).
- Routes parse HTTP and pick status codes, services own the rules, and only
  `server/src/db/` touches SQL. Service functions take a `Db` handle as their
  first argument.
