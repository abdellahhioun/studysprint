# AGENTS.md

StudySprint is a small study planner: a React + TypeScript + Vite frontend and a
Node/Express API backed by SQLite.

## Layout

```
studysprint/
  client/            React 19 + Vite + TypeScript SPA
    src/             components, pages, api client
  server/            Express 5 API (ESM, TypeScript)
    src/routes/      HTTP layer (parsing + status codes only)
    src/services/    business rules, no Express types
    src/db.ts        SQLite connection + ordered migrations
    tests/           Vitest + Supertest API tests
```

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
  instants — see `server/src/services/dateRange.ts` and `client/src/lib/dates.ts`.
- Errors return `{ "error": "message" }` with 400 (bad input) or 404 (missing).
- Service functions take a `Db` handle as their first argument; routes never
  touch SQL directly.
