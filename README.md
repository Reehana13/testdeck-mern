# TestDeck

**A MERN application for managing test cases, test runs and defects in one place.**

QA teams often keep test cases in one spreadsheet, results in another and bugs in a third tool. Then nobody can answer simple questions: *Which bug came from which failed test? Was the fix retested? How much of each area has actually been run?* TestDeck links all three. You write a test case, record each run (Pass / Fail / Blocked), log a bug straight from a failed run (pre-filled and linked), retest it, and watch a live coverage matrix and defect dashboard update.

The demo data is a real QA project: the 42 test cases and 10 findings from my Code0 extension assessment.

![Dashboard](docs/screenshots/03-dashboard.png)

---

## Features

| Area | What you can do |
| --- | --- |
| **Accounts** | Register / sign in (JWT, bcrypt-hashed passwords), session restore on reload, auto sign-out on expired tokens |
| **Projects** | Create projects with a short key (e.g. `C0QA`) and the repository under test; per-project counts on the project list; cascade delete |
| **Test cases** | Create / edit / delete with scenario, area, priority, preconditions, steps, expected result, evidence; human-readable IDs (`TC-001`) issued atomically per project |
| **Test runs** | Record Pass / Fail / Blocked runs with actual result and notes; full **run history** per test case (who, when, what). Failing or blocked runs must include an actual result |
| **Bugs** | Log defects, usability issues and feature requests with severity (Low–Critical), priority (P1–P4), status workflow (Open → In Progress → Fixed → Verified/Closed/Won't Fix), environment, steps to reproduce, expected/actual result and evidence |
| **Traceability** | One click from a failed test to a pre-filled bug linked to that test; links shown both ways; links limited to the same project; deleting a test unlinks it from bugs |
| **Retest rule** | A bug can't be marked **Verified** without retest/regression notes (enforced in the API and the UI) |
| **Dashboard** | Pass rate, execution progress, open bugs, **scenario coverage matrix** (area × status with stacked bars), defects by severity and type |
| **Find things** | Filter test cases by status / area / priority, debounced search, pagination; filter bugs by type / severity / status; filters live in the URL so views can be shared |
| **Export** | Test cases and bugs as CSV (RFC 4180, spreadsheet-formula-injection safe) |
| **UX** | Inline field validation, toasts, loading / empty / error states with retry, 404 pages, keyboard focus styles, ARIA-linked errors, light & dark themes, responsive down to phone width |

## Tech stack

| Layer | Technology |
| --- | --- |
| Database | **MongoDB** with **Mongoose 9** (schemas, indexes, aggregation pipelines) |
| API | **Node.js** + **Express 5** (native async error handling), Zod 4 validation, JWT auth, Helmet, CORS, rate limiting, Morgan |
| Frontend | **React 19** + React Router 7, Vite 8, plain CSS with design tokens (no UI framework) |
| Testing | Vitest + Supertest + mongodb-memory-server (API), Vitest + Testing Library (UI), Playwright (end-to-end) |
| Tooling | ESLint 10 (incl. React Hooks rules), Docker Compose for MongoDB, Code0 VS Code extension |

## Architecture

```
┌──────────────────────── client (React SPA) ──────────────────────┐
│ pages/  ── Auth, Projects, Dashboard, TestCases, TestCaseDetail, │
│            TestCaseForm, Bugs, BugDetail, BugForm                 │
│ components/ ── Layout, ProtectedRoute, ProjectLayout, ui.jsx      │
│ context/ ── AuthContext (session), ToastContext                   │
│ hooks/useAsync ── data loading with stale-response protection     │
│ api/client.js ── fetch wrapper: token, ApiError, field errors     │
└───────────────────────────┬──────────────────────────────────────┘
                            │ /api (Vite proxy in dev)
┌───────────────────────────▼──────────── server (Express) ────────┐
│ routes/      authRoutes, projectRoutes (nested resources)         │
│ middleware/  requireAuth (JWT) → loadProject (ownership) →        │
│              validate (Zod) → controller → errorHandler           │
│ controllers/ auth, project, testCase, bug, export                 │
│ services/    summary (aggregation: coverage matrix, metrics)      │
│ models/      User, Project, TestCase (+ embedded runs), Bug       │
└───────────────────────────┬──────────────────────────────────────┘
                            ▼
                         MongoDB
```

**Request pipeline:** `helmet → cors → json(200kb) → requireAuth → loadProject → validate(schema) → controller → errorHandler`. Every error, whether validation, cast, duplicate key, malformed JSON, auth, 404 or unexpected, comes back in one shape: `{ "error": { "message", "details?": [{ "field", "message" }] } }`. The client maps `details` straight onto form fields.

### Data model

```
User ──< Project ──< TestCase { code TC-###, status, runs[] {status, actualResult, notes, executedBy, executedAt} }
                └──< Bug { code BUG-###, type, severity, priority, status, retestNotes, linkedTestCases[] → TestCase }
```

* `Project.testCaseSeq` / `bugSeq` are incremented with an atomic `$inc`, so concurrent creates never get duplicate codes (covered by a test that fires 10 parallel requests).
* Unique indexes: `User.email`, `(owner, key)` on projects, `(project, code)` on test cases and bugs.
* Ownership is enforced at the API: another user's project returns **404**, not 403, so project IDs can't be probed.

### API

All routes except auth and health need `Authorization: Bearer <token>`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Liveness + DB status (503 when DB is down) |
| POST | `/api/auth/register` · `/api/auth/login` | Create account / sign in → `{ user, token }` |
| GET | `/api/auth/me` | Current user |
| GET, POST | `/api/projects` | List (with counts) / create |
| GET, PATCH, DELETE | `/api/projects/:projectId` | Read / update / delete (cascades) |
| GET | `/api/projects/:projectId/summary` | Dashboard metrics + coverage matrix |
| GET | `/api/projects/:projectId/export/:type` | CSV export, `type` = `test-cases` \| `bugs` |
| GET, POST | `/api/projects/:projectId/test-cases` | List (`status, area, priority, q, page, limit`) / create |
| GET, PATCH, DELETE | `/api/projects/:projectId/test-cases/:id` | Read (with run history + linked bugs) / update / delete |
| POST | `/api/projects/:projectId/test-cases/:id/runs` | Record a run |
| GET, POST | `/api/projects/:projectId/bugs` | List (`type, severity, status, q, page, limit`) / create |
| GET, PATCH, DELETE | `/api/projects/:projectId/bugs/:id` | Read / update / delete |

## Getting started

### Prerequisites

* Node.js **20+** (developed on Node 22/26)
* MongoDB: pick **one** of
  * no install: `npm run dev:memory` runs an in-memory MongoDB and seeds demo data
  * Docker: `docker compose up -d`
  * a local `mongod`, or a MongoDB Atlas connection string

### Install

```sh
git clone https://github.com/<your-username>/testdeck.git
cd testdeck
npm run install:all          # root + server + client dependencies
cp server/.env.example server/.env   # then set JWT_SECRET (and MONGO_URI if not local)
```

Set `DEMO_USER_PASSWORD` in `server/.env` to a unique password before using either seeded-data option below. The password is intentionally not included in the repository.

### Run

```sh
# Option A — in-memory DB, demo data loaded automatically
npm run dev:memory

# Option B — real MongoDB
docker compose up -d         # or point MONGO_URI at your own instance
npm run seed                 # optional: load the demo project
npm run dev
```

Open **http://localhost:5173** and sign in with the demo account **`demo@testdeck.dev`** using the password you set in `server/.env`, or register a new one. The API listens on **http://localhost:5001**.

### Environment variables (`server/.env`)

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `5001` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/testdeck` | |
| `JWT_SECRET` | dev-only fallback | **Required** when `NODE_ENV=production` (startup fails without it) |
| `JWT_EXPIRES_IN` | `7d` | |
| `DEMO_USER_PASSWORD` | *(unset)* | Required by `npm run seed` and `npm run dev:memory` |
| `CLIENT_ORIGIN` | `http://localhost:5173` | CORS allow-list (comma-separated) |

### Scripts (root)

| Command | Does |
| --- | --- |
| `npm run dev` / `npm run dev:memory` | API + web with hot reload |
| `npm test` | API and UI unit/integration tests |
| `npm run e2e` | Playwright end-to-end tests (starts its own isolated stack) |
| `npm run lint` | ESLint for server and client |
| `npm run build` | Production build of the client |
| `npm run seed` | Reset and load the demo data |

## Testing

| Suite | Tool | Tests | What it covers |
| --- | --- | ---: | --- |
| API integration | Vitest + Supertest + in-memory MongoDB | **29** | Auth (hashing, duplicate email, generic login error, token checks), validation messages, ownership/404s, project key rules, atomic code sequencing under concurrency, filters/search/pagination, regex-injection-safe search, run history, retest rule, cross-project link rejection, cascade/unlink on delete, summary aggregation, CSV escaping & formula-injection, security headers, malformed JSON |
| UI | Vitest + Testing Library | **9** | Client-side validation without network calls, server error display, token storage & redirect, ARIA error wiring, API client error mapping, network-failure message |
| End-to-end | Playwright (Chromium, production build) | **5** | Route protection; sign-in errors; **full workflow**: project → test case → failed run → bug from failed test → retest rule → retest Pass → Verified → dashboard numbers → CSV download → reload → sign-out; seeded data filters/search/pagination; 404 states |

Latest run: **43/43 passing**, lint clean, production build OK. Details and the bugs found along the way: [docs/TESTING.md](docs/TESTING.md).

## Screenshots

| | |
| --- | --- |
| ![Sign in](docs/screenshots/01-login.png) | ![Projects](docs/screenshots/02-projects.png) |
| ![Filtered test cases](docs/screenshots/04-test-cases-filtered.png) | ![Test case with run form and history](docs/screenshots/05-test-case-detail.png) |
| ![Bugs](docs/screenshots/06-bugs.png) | ![Bug detail](docs/screenshots/07-bug-detail.png) |
| ![Dark mode](docs/screenshots/09-dashboard-dark.png) | ![Mobile](docs/screenshots/10-dashboard-mobile.png) |

## AI development experience — Code0

I used the **Code0 (CodeZero AI IDE) v2.3.0** VS Code extension during development, through its code-intelligence index (its Chat views need a Frigga sign-in, which wasn't available). The full log, with what I checked myself for each task, is in **[docs/CODE0_USAGE.md](docs/CODE0_USAGE.md)**. Three tasks:

1. **API map verification.** Code0 indexed the repository and listed every Express route with its full mounted path. I compared it with the API table above: 22/22 routes matched, including nested `/:projectId` mounts. Confirmed the documentation was complete.
2. **Model and controller discovery.** Code0 found all 4 Mongoose models and all 25 controller functions. Cross-checked against `server/src/models` and the route files.
3. **Spotting blind spots.** Code0 did *not* index the 8 arrow-function helpers, including the `validate` middleware that guards 11 routes. I checked by grepping the source, and reported it to Frigga as a defect (BUG-001 in my Code0 QA report). Since then I check middleware-related answers against the source myself.

## Known limitations

* **Single-owner projects:** no team members, roles or sharing yet.
* **Bearer token in `localStorage`:** simple and stateless, but readable by injected scripts. An HTTP-only cookie with CSRF protection would be safer. There's no refresh token and no server-side revocation.
* **No file uploads:** evidence is stored as a link or file name, not an attachment.
* **Search is substring (`$regex`) based:** fine for hundreds of test cases per project; a text index or Atlas Search would scale better.
* **Run history is embedded** in the test case document. That's fine for typical use, but unbounded growth would eventually need its own collection.
* **No bug change history / comments**, and the "Verified" rule is the only enforced status transition.
* **CSV export only** (no `.xlsx`, no import).
* Rate limiting is in-memory (per process).

## Project structure

```
testdeck/
├── client/                 React app (Vite)
│   └── src/ api/ components/ context/ hooks/ pages/ utils/ __tests__/ styles.css
├── server/                 Express API
│   ├── src/ config/ controllers/ middleware/ models/ routes/ services/ validators/ utils/ seed/
│   │   app.js  server.js  dev-memory.js
│   └── tests/              API integration tests
├── e2e/                    Playwright specs (+ screenshot capture)
├── docs/                   TESTING.md, CODE0_USAGE.md, screenshots/
├── docker-compose.yml      Local MongoDB
└── playwright.config.js
```
