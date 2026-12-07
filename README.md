# StudySprint

A small study planner: keep track of assignments with a due date and a subject, mark them done, and see today's weather in Marseille while you work.

React + TypeScript + Vite on the front end, a small Express API on the back end, SQLite for storage.

## Stack

| Layer | Choice |
| --- | --- |
| Web | React 19, Vite, TypeScript |
| API | Node.js, Express 5, TypeScript (ESM, run with tsx) |
| Storage | SQLite via better-sqlite3 |
| Tests | Vitest, Supertest (API), Testing Library + jsdom (web) |
| Weather | Open-Meteo forecast API, no key required |

## Requirements

Node.js 20 or newer and npm 10+. The project is a two-package npm workspace (`client` + `server`), so every command runs from the repo root.

## Getting started

```bash
npm install
npm run dev
```

That starts both processes:

| Process | URL |
| --- | --- |
| API | http://localhost:3001 |
| Web | http://localhost:5173 |

The Vite dev server proxies `/api` to `http://localhost:3001`, so the front end always calls relative paths and there is no CORS or base-URL configuration to think about.

The database file is created on first boot at `server/data/studysprint.db` (git-ignored). Point it somewhere else with the `DATABASE_FILE` environment variable; tests use an in-memory database and never touch the file.

## Scripts

| Task | Command |
| --- | --- |
| Install | `npm install` |
| Run API + web | `npm run dev` |
| Run API only (`:3001`) | `npm run dev:api` |
| Run web only (`:5173`) | `npm run dev:web` |
| All tests | `npm test` |
| API tests only | `npm run test --workspace server` |
| Web tests only | `npm run test --workspace client` |
| Watch API tests | `npm run test:watch --workspace server` |
| Typecheck | `npm run typecheck` |
| Production build | `npm run build` |
| Lint (web) | `npm run lint --workspace client` |

A feature is not done until `npm test` is green.

## API

Every route lives under `/api` and speaks camelCase JSON.

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| GET | `/api/health` | – | `{ status: "ok" }` |
| GET | `/api/weather` | – | `{ weather }` for Marseille, proxied from Open-Meteo |
| GET | `/api/tasks` | – | `{ tasks: Task[] }`, filters `?done=true\|false`, `?subject=` |
| POST | `/api/tasks` | `{ title, subject, dueDate? }` | `201 { task }` |
| GET | `/api/tasks/:id` | – | `{ task }` |
| PATCH | `/api/tasks/:id` | any subset of `{ title, subject, dueDate, done }` | `{ task }` |
| DELETE | `/api/tasks/:id` | – | `204` |

A task looks like this:

```json
{
  "id": 1,
  "title": "Finish the algorithms sheet",
  "subject": "Algorithms",
  "dueDate": "2025-03-14",
  "done": false,
  "status": "today",
  "createdAt": "2025-03-14T09:12:04.000Z",
  "updatedAt": "2025-03-14T09:12:04.000Z"
}
```

`status` is derived on every request and is one of `overdue`, `today`, `upcoming`, `done`, `none`. Errors come back as `{ "error": "message" }` with `400`, `404`, `502` or `500`.

### Weather

`GET /api/weather` asks the [Open-Meteo forecast API](https://open-meteo.com/en/docs) for the current conditions in Marseille (43.2965, 5.3698, `Europe/Paris`) plus today's minimum and maximum. WMO weather codes are mapped to human descriptions in `server/src/services/weatherService.ts`. The response is cached for 10 minutes and the upstream call is made server-side, so the browser never talks to Open-Meteo directly and no API key is involved.

## Project layout

```
studysprint/
  client/                  React 19 + Vite SPA
    src/api.ts             typed fetch wrapper around /api
    src/pages/             TasksPage
    src/components/        TaskItem, StatusBadge, WeatherCard
    src/lib/dates.ts       calendar-day helpers (todayIso, formatDueDate)
  server/                  Express 5 API
    src/app.ts             app factory, mounted on /api
    src/routes/            HTTP layer: parsing, status codes, caching
    src/services/          business rules: validation, status, Open-Meteo client
    src/db/                connection, migrations and the SQL repository
    tests/                 Vitest + Supertest API tests
```

Routes parse HTTP and choose status codes, services own the rules, and only `server/src/db/` touches SQL. Service functions take a `Db` handle as their first argument, which is what lets the tests run against a throwaway in-memory database.

## Dates and timezones

A due date is a calendar day, not an instant. It is stored and sent as a `YYYY-MM-DD` string, and `status` compares local calendar days instead of timestamps. That sounds pedantic until it goes wrong: comparing against an instant such as noon UTC made every task due today flip to "overdue" at 13:00 in Paris during winter. `server/src/services/tasksService.ts` and `client/src/lib/dates.ts` now share the calendar-day rule, and the API tests pin `TZ=Europe/Paris` so the regression stays fixed.

## Database changes

Schema changes are appended to the `MIGRATIONS` array in `server/src/db/index.ts` — new strings only, never an edit to an existing one. `PRAGMA user_version` records how many migrations have been applied, so an existing database upgrades itself on boot.

## Contributing

`AGENTS.md` holds the same commands and conventions in the form agents read. Keep the layering (routes → services → db), keep the calendar-day rule, and make sure `npm test` and `npm run typecheck` pass before opening a pull request.
