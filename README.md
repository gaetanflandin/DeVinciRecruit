# DevOps Lab – Student Project (Node.js + Jira/GitHub + CI/CD)

This repository is a **teaching template** for a 4-student DevOps mini-project.
It demonstrates a realistic workflow: **PLAN (Jira) → CODE (Git/VS Code) → BUILD/TEST (GitHub Actions) → REVIEW (PRs) → DEPLOY (optional)**.

> **What you get here**
> - Minimal **Express** API with auto-mounted routes
> - **Vitest + Supertest** for integration & unit tests
> - Coverage thresholds enforced in CI
> - **GitHub Actions** workflow for lint + tests + coverage artifact
> - Clear file layout for a team of 4

---

## Quickstart

```bash
npm ci
npm run dev          # http://localhost:3000
npm test -- --coverage
```

Open `coverage/index.html` for a visual coverage report (locally).

---

## Routes

- `GET /` – basic JSON greeting
- `GET /health` – health check (200 OK)
- `GET /version` – returns `{ version }` from `package.json`
- `GET /info` – returns `{ name, version, node, uptime }`
- `GET /boom` – triggers an error to test the global error handler

Routes are **auto-mounted** from `src/routes/auto/*.route.js` so each student can add a file without touching `src/app.js` (fewer merge conflicts).

---

## Tests

- **Integration tests** (Supertest) target HTTP endpoints in `test/*.test.js`.
- **Unit tests** target internal logic in `test/unit/*.test.js`.

Coverage thresholds (Lines/Functions/Statements ≥ 80%, Branches ≥ 70%) are set in `vitest.config.js`.
If coverage drops below thresholds, CI fails and blocks the merge (quality gate).

---

## Branch & Commit Convention (Jira-friendly)

- Branch: `feature/<ISSUE-KEY>-<short-desc>` → e.g., `feature/SHMS-12-info-endpoint`
- Commit: `feat(<ISSUE-KEY>): <what>` → e.g., `feat(SHMS-12): implement /info endpoint`
- PR title: `<ISSUE-KEY> | <title>` → e.g., `SHMS-12 | Add /info endpoint`

If you install **GitHub for Jira**, issues will link automatically when the key appears in branch/commit/PR.

---

## CI (GitHub Actions)

A workflow is included at `.github/workflows/ci.yml` that runs on pushes and PRs to `main`:

- Install Node and deps
- `npm run lint`
- `npm test -- --coverage`
- Upload `coverage/` as an artifact

> Badge (enable after first run):
>
> ```md
> ![CI](https://github.com/<org>/<repo>/actions/workflows/ci.yml/badge.svg)
> ```

---

## Project layout

```
src/
  app.js          # Express app (auto-mount + global error handler)
  index.js        # server entry (not used by tests)
  routes/auto/    # students add *.route.js files here
  utils/          # small testable helpers
test/
  *.test.js       # integration (HTTP) tests
  unit/*.test.js  # pure unit tests
```

---

## Useful scripts

- `npm run dev` – start dev server with nodemon
- `npm test` – run all tests (Vitest)
- `npm test -- --coverage` – with coverage
- `npm run lint` – ESLint check

Enjoy the lab!


## Lab 6: Recruitment decisions

`PATCH /api/applications/:id/decision` updates the same MongoDB-backed applications
created by `POST /api/applications` and read through `GET /api/applications` or
`GET /api/applications/:id`.
Send JSON such as `{ "decision": "accepted" }`. Supported values are `accepted`,
`rejected` and `pending`. The existing application model starts at `pending`,
which also matches the BRD; the SDD's final values are `accepted` and `rejected`.
Success returns HTTP 200 with `id`, `status`, `decidedBy` and `decidedAt`.
Final decisions record the demo user ID and a server-generated ISO timestamp.
Returning to pending clears both final metadata fields to null. Presidents may
revise a decision; only the latest decision is retained in MongoDB.
Invalid or missing decisions return 400; unknown or malformed IDs return 404.
Errors use the existing centralized error handler.

**Demonstration only, not production security:** no authentication system exists
in this project yet. This route requires `X-Demo-Role: president` and a nonempty
`X-Demo-User-Id` (for example `president-1`). Missing identity or another role
returns 403 before application lookup. These headers are client-controlled and
can be forged. Applications store an association ID, but this demonstration checks the role
header only and cannot restrict presidents to their own association. Replace it with verified identity and association membership checks
before production use. Existing application GET routes remain unauthenticated.

The decision route accepts only the decision value and never stores request
notes, roles, or supplied decision metadata. Its response contains only decision
fields. There is currently no internal-notes storage feature; this change does
not add one. Full decision history and email notifications described
in the SDD remain future integrations.

The Postman collection includes accepted, rejected and pending decisions, as
well as invalid input, an unknown application and an unauthorized demo role.
Run the whole collection in order as described below, so its application exists
before the decision requests. The demo headers do not provide real security.


## Lab 6: Application Forms CRUD

Application forms are association-created questionnaires, separate from student
applications. The dedicated auto-mounted `forms.route.js` exposes:

| Method | Endpoint | Success |
| --- | --- | --- |
| GET | `/api/forms` | 200, array (initially empty) |
| GET | `/api/forms/:id` | 200, form |
| POST | `/api/forms` | 201, form and Location header |
| PUT | `/api/forms/:id` | 200, replacement form retaining its ID |
| DELETE | `/api/forms/:id` | 204, empty body |

Required fields are positive integer `associationId`, nonblank `title`, nonempty
`fields`, and `openDate` before `closeDate`. Optional `templateId` must be a
positive integer when supplied. Dates accept `YYYY-MM-DD` or UTC ISO timestamps
(`YYYY-MM-DDTHH:mm:ssZ`, with optional three-digit milliseconds).
The SDD does not specify the structure of individual fields; this implementation
uses unique, nonblank `name` and `type` in each field object. Supported types are
`text`, `textarea`, `email`, `number`, `date`, `select`, and `checkbox`. Optional
`label` must be nonblank and `required` must be boolean. Select fields require a
nonempty array of nonblank string `options`. Unknown properties are ignored.
PUT requires the complete model and removes an omitted optional templateId.
IDs are generated by the server and never reused during the process lifetime.
Validation failures return 400; unknown or malformed resource IDs return 404,
using the existing error handler. Forms are stored in MongoDB.

No additional student submission endpoints were introduced. Recruitment
Decisions use the existing `/api/applications` endpoints.
Applications may optionally include a positive numeric `formId`. When present,
the form must exist and belong to the selected association. Referenced forms
cannot be deleted or reassigned until their applications are removed (409).
Applications without a form remain supported.
Association IDs are checked against MongoDB. Template IDs are validated
structurally; this lab does not add template existence checks or authentication. Field changes to
forms with applications remain possible; answer/schema versioning is future work.

## Postman collection

Import `postman/DeVinciRecruit.postman_collection.json` and run the entire
collection in order against an isolated test server. It covers CRUD for
associations, students, applications, forms and interviews, plus recruitment
decisions and error cases. It creates its own resources, captures their IDs and
cleans them up at the end. Use a fresh run of the whole collection, not an
individual cleanup request; interrupted runs may leave test data behind.

The first request resets the IDs and generates a unique email suffix and
interview date. The rooms are predefined by the API. A colliding room booking
can still cause a 409 and should be investigated, not ignored. The collection
uses `baseUrl` (default `http://localhost:3000`) and the demo president ID
stored as a collection variable. Run it only on a server and database reserved
for testing: MongoDB-backed records persist until deleted.
The tests use Postman assertions. Running only the decisions or forms folder
requires creating their prerequisite resources first.

For a dedicated local Postman server, start the MongoDB test container using
the command below, then in a separate PowerShell terminal run:

```powershell
$env:NODE_ENV = 'test'
$env:MONGODB_TEST_URI = 'mongodb://127.0.0.1:27027'
$env:POSTMAN_TEST_DB = 'devincirecruit_test_postman_' + [guid]::NewGuid().ToString('N')
node --input-type=module -e "import app from './src/app.js'; import { connectToDb } from './src/db/mongo.js'; await connectToDb(process.env.POSTMAN_TEST_DB); app.listen(3000, '127.0.0.1', () => console.log('Isolated Postman server listening on 127.0.0.1:3000'));"
```

Keep this terminal open while running the collection, then stop the server with
Ctrl+C. Stopping the temporary MongoDB container removes its temporary storage.
Avoid running another service on port 3000 when following these instructions.

## Isolated MongoDB tests

Start the dedicated loopback-only MongoDB container, then configure the test URI
in the shell. Tests never read the development `.env` and reject remote URIs.
The container uses temporary storage; each suite creates and removes its own
randomly named test database. Do not use this port for other MongoDB instances.

```powershell
docker compose --env-file test/docker-test.env -f compose.test.yaml up -d --wait
$env:MONGODB_TEST_URI = 'mongodb://127.0.0.1:27027'
npm run lint
npm test
npm test -- --coverage
docker compose --env-file test/docker-test.env -f compose.test.yaml down
```

## Lab 6 reference and decision rules

Students require a valid email and a study year from 1 to 5. Interview dates
use valid YYYY-MM-DD values and times use HH:mm, with start before end. Forms
and interviews require an existing association, and booking requires an existing
student. Associations and students referenced by recruitment data cannot be
deleted (409); remove dependent records first. The demo interview fixture is no
longer preloaded because its association was not guaranteed to exist.

PUT cannot change a final application decision or move away from one; use the
demo-authorized decision PATCH. These cross-collection checks are not transactional across concurrent requests.

## Lab 7 MongoDB architecture

Associations, students, applications, forms and interviews are stored in
MongoDB. Routes delegate to controllers, and Mongoose models define the schemas.
The shared Counter model supplies numeric public IDs through pre-save middleware.
The application model normalizes email and indexes association and email as a
unique pair. Query helpers support association filtering, available interviews
and overlapping room slots. Decisions and form links persist on applications.

Booking uses a conditional update to prevent booking the same slot twice. Room
overlap checks and cross-collection reference checks are separate operations,
not transactions; concurrent requests can still race. The list of rooms remains
static configuration. Mongoose timestamps are maintained on persisted records.
