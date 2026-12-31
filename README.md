# Caretime

**[Open the live demo](https://caretime-shivansh3187.onrender.com/)** · [Service health](https://caretime-shivansh3187.onrender.com/healthz)

The free service can take about a minute to wake up after inactivity. Use **Sign up** with fictional details to try the patient workflow. Doctor access uses pre-created demo accounts shared privately.

A small appointment booking application for a fictional clinic. Patients can find doctors and book 30-minute visits. Doctors set weekly hours and manage their own schedules. The React build and JSON API run as one Express application backed by MongoDB.

This is an internship demo. Use made-up information only. No real appointments are made.

## Run on Windows

Use Node.js 24 with npm and a running MongoDB Community server. Development was verified with Node 24.15 and MongoDB 9.0.4. The database URL defaults to `mongodb://127.0.0.1:27017/caretime`. Change it in `.env` before seeding if needed.

In PowerShell, clone the repository and enter the project folder. If you already have a copy, start in that folder and skip the first two commands.

```powershell
git clone https://github.com/Shivansh3187/caretime.git
Set-Location -LiteralPath .\caretime
Get-Service -Name MongoDB
npm.cmd ci
npm.cmd run setup
npm.cmd run seed
npm.cmd run build
npm.cmd start
```

Open [Caretime](http://127.0.0.1:3000). If the service is stopped, run `Start-Service -Name MongoDB` from an elevated PowerShell window. For a separately managed database, skip the Windows service check. Stop Express with Ctrl+C.

**Returning to an existing setup** — Run `npm.cmd start`. Rebuild after client changes. To edit with hot reload, stop the existing server and run `npm.cmd run dev`. Open the Vite URL printed in the terminal, normally [localhost:5173](http://localhost:5173). Vite forwards `/api` to Express on port 3000. Keep that port or change the proxy in `vite.config.js` too.

### Demo accounts

`npm.cmd run setup` creates random values in a Git-ignored `.env` and leaves an existing file alone. View only the two demo password lines privately before presenting. Do not share your screen while displaying secrets.

```powershell
Select-String -Path .env -Pattern '^DEMO_(PATIENT|DOCTOR)_PASSWORD='
```

| Role | Email | Local password variable |
| --- | --- | --- |
| Patient Riya Sen | patient@example.test | `DEMO_PATIENT_PASSWORD` |
| Second patient Dev Kapoor | dev@example.test | `DEMO_PATIENT_PASSWORD` |
| Dr. Ananya Rao | doctor@example.test | `DEMO_DOCTOR_PASSWORD` |
| Remaining five doctors | doctor2@example.test through doctor6@example.test | `DEMO_DOCTOR_PASSWORD` |

The seed upserts demo accounts by email and role, updates password hashes and profiles, and creates missing schedules. It retains edited hours and existing visits. Riya has one past visit with Dr. Rao so completion can be demonstrated immediately under **Past**. Repeating the seed preserves its completed status. To practise from scratch, use a fresh local database name in `MONGODB_URI`, seed it and restart Express. Share individual demo logins privately. Never share the whole environment file or the session key.

### Configuration

| Variable | Meaning |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string including the database name |
| `SESSION_SECRET` | Random signing secret, at least 32 characters |
| `DEMO_PATIENT_PASSWORD` and `DEMO_DOCTOR_PASSWORD` | Used by the seed. The hosted instance uses separate demo passwords stored privately in Render |
| `CARETIME_DEMO` | Production seeding requires the literal value `true` and a database named `caretime_demo` |
| `PORT` | Express port, default 3000 |
| `NODE_ENV` | Use development for local HTTP. Production requires HTTPS and assumes one trusted reverse proxy |
| `MONGOMS_SYSTEM_BINARY` | Optional path to mongod for tests. An example appears in `.env.example` |

## Using the app

- Search by name or specialty, filter by specialty, and sort by earliest availability, experience or name. The directory previews the next 14 days. The date input can look further ahead.
- Pick a doctor, date and time. Sign up as a patient or log in, then confirm. A selected slot is not reserved until the write succeeds.
- Open **My appointments** to cancel a future booking or review past and cancelled visits. Cancellation frees the time immediately.
- Doctors sign in through the same form. Select **Working hours** to choose weekdays and one shared opening and closing time. Deselecting all days pauses new bookings. Existing appointments remain.
- Doctors use **Appointments → Past** to complete visits that have started. Future visits cannot be completed early. Both roles can log out. Refreshing restores the session and opens the role's home view.

## Architecture and choices

| Part | Choice and reason |
| --- | --- |
| Interface | React and Vite keep the forms, dialog state and lists in small JavaScript components. Tailwind handles layout and spacing, with CSS for shared visual details. Manrope and the illustrations are local assets |
| API | Node and Express 5 run JavaScript on the server. A single origin simplifies cookie handling. Zod checks request shapes before queries |
| Storage | MongoDB stores schedules and visits. Mongoose defines references and indexes. A partial unique index makes concurrent bookings safe |
| Authentication | bcrypt hashes passwords. express-session and connect-mongo keep session state on the server and support logout |
| Tests | Vitest and Supertest run real HTTP handlers with a temporary MongoDB server and independent cookie jars |

```text
client/
  main.jsx                  navigation, session, notifications
  api.js, dates.js          fetch helper, loading state, IST formatting
  components/               registration, directory, booking, visits and hours
  style.css                 responsive styling
public/                     logo, generated calendar and portraits
server/
  index.js, app.js          entry point and configurable Express app
  config/                   MongoDB connection and index readiness
  routes/                   HTTP methods and role guards
  controllers/              request validation, queries and response logic
  middleware/               authentication, authorization and errors
  services/slots.js         shared slot computation and booking validation
  models/                   four Mongoose models
scripts/                    local setup and repeatable demo data
tests/                      API integration suite
vite.config.js              client plugins, development proxy and Vitest
```

## Data model

| Collection | Fields and relationships | Indexes beyond the MongoDB primary key |
| --- | --- | --- |
| users | name, lowercase email, passwordHash, role | Unique email |
| doctors | doctorId references a doctor user, specialty, experience, portrait number | Unique doctorId |
| availabilities | doctorId references a doctor user, days 0–6 with Sunday 0, start and end in IST | Unique doctorId |
| appointments | patientId and doctorId reference users, startsAt is a BSON Date, status, timestamps | Partial unique booking key, patientId + startsAt, doctorId + status + startsAt |
| sessions | Managed by connect-mongo, holds session identity and expiry | Expiry index managed by the store |

Use the public doctor `id` as `doctorId`. It is the User identifier, not the separate profile identifier. One doctor has one profile and one schedule. Many appointments can reference either user. A visit lasts 30 minutes, so no end timestamp is stored.

### Why simultaneous requests are safe

```js
schema.index({ doctorId: 1, startsAt: 1 }, {
  unique: true,
  partialFilterExpression: { status: 'booked' }
})
```

Two requests can read the same free slot. Both may pass validation. MongoDB allows only one active insert for that pair. The losing write raises error 11000 and the error middleware returns HTTP 409. The client refreshes available times. Index creation finishes before the server listens. A cancellation updates the status in place, removing the document from that index while retaining history. Completion is restricted to started appointments so it cannot reopen a future time.

The server computes weekdays in India, generates starts at :00 or :30, checks that the full interval fits before closing, and rejects elapsed starts. A 09:00 IST start is 03:30 UTC. Availability and booking use the same generator. The browser formats timestamps in Asia/Kolkata regardless of its own time zone.

## API reference

All paths are relative to `/api`. Send JSON with `Content-Type: application/json` on every mutation, including `{}` for actions. Same-origin fetch includes the session cookie. All successful responses are JSON except logout. IDs and dates in the following examples are illustrative.

| Method and path | Access | Input and success |
| --- | --- | --- |
| POST /auth/register | Public | name, email, password → 201 session user, always a patient |
| POST /auth/login | Public | email, password → 200 session user |
| GET /auth/me | Public | 200 session user or null |
| POST /auth/logout | Public | {} → 204 and session destroyed |
| GET /doctors | Public | Optional `?specialty=Cardiology` → 200 array of public profiles with nextSlot |
| GET /doctors/:id/slots | Public | Required `?date=2030-06-03` → 200 array of free UTC timestamps for that IST day |
| GET /availability | Doctor | 200 own weekly schedule |
| PUT /availability | Doctor | days, start, end → 200 updated schedule |
| GET /appointments | Signed in | 200 own appointments with names populated for doctorId and patientId |
| POST /appointments | Patient | doctorId, startsAt → 201 booked appointment |
| PATCH /appointments/:id/cancel | Owning patient | {} → 200 cancelled future appointment |
| PATCH /appointments/:id/complete | Assigned doctor | {} → 200 completed started appointment |

Example registration body, with the password supplied privately at runtime

```json
{"name":"Demo User","email":"demo@example.test","password":"<your private password>"}
```

Example session response

```json
{"id":"65e000000000000000000001","name":"Demo User","role":"patient"}
```

A weekly availability update and an example response from the slots endpoint for a Monday

```json
{"days":[1,2,3,4,5],"start":"09:00","end":"10:00"}
```

```json
["2030-06-03T03:30:00.000Z","2030-06-03T04:00:00.000Z"]
```

Example booking body and selected fields of the 201 response

```json
{"doctorId":"65e000000000000000000002","startsAt":"2030-06-03T03:30:00.000Z"}
```

```json
{"_id":"65e000000000000000000003","doctorId":"65e000000000000000000002","patientId":"65e000000000000000000001","startsAt":"2030-06-03T03:30:00.000Z","status":"booked"}
```

Error responses use one key, for example `{"error":"That time was just booked. Please choose another slot."}`. Statuses include 400 for invalid input, 401 for missing login or invalid credentials, 403 for wrong role, 404 for missing or ineligible resources, 409 for duplicates, 413 for oversized bodies, 415 for missing JSON content type, 429 for too many failed attempts and 500 for unexpected errors.

### Authentication walkthrough

Registration hashes the password with bcrypt cost 12. Login loads the otherwise hidden hash and compares it with bcrypt. Both regenerate the session ID and save only the user's id, name and role as session identity. The browser stores a signed HttpOnly, SameSite=Lax cookie with an eight-hour lifetime. Secure is enabled in production. Requests use the session's identity. Role guards and owner-scoped database filters handle authorization. The server accepts JSON writes, sets Helmet headers and does not enable cross-origin access. Logout destroys the stored session and clears the cookie.

## Testing

```powershell
npm.cmd test
npm.cmd test -- --reporter=verbose
npm.cmd run build
```

The suite runs 15 cases against a fresh mongod on a temporary port. It ignores the application's database URI. It detects the MongoDB 9.0 Windows binary, accepts `MONGOMS_SYSTEM_BINARY` or lets the test library download a binary. The first download needs network access. A version notice is expected if a local binary differs from the library default.

Tests cover session creation and logout, public filtering, UTC storage, concurrent requests, past and invalid intervals, days off, ownership, cancellation, reuse and completion. The race test sends two authenticated Supertest requests with `Promise.all` and asserts the response codes and active database count. Vitest uses the thread pool because the initial worker process exited unexpectedly on the development machine.

## Deployment and limitations

### Hosted interview demo

The live demo runs on a Render Free web service and a separate MongoDB Atlas free cluster in Singapore. The service was configured manually from the public repository with the settings in `render.yaml`. The following steps describe how to reproduce it with a Blueprint.

1. Use a dedicated [Atlas free cluster](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/). Create a database user limited to readWrite on `caretime_demo`. Put `/caretime_demo` before the query string in the Atlas driver URI. Percent-encode special characters in the credentials.
2. In Render, create a [Blueprint](https://render.com/docs/blueprint-spec) from the repository containing `render.yaml`. Check that the service plan is Free. Supply the Atlas URI as `MONGODB_URI` in Render's secret form. Keep it out of source control, logs and screenshots.
3. Copy the service's [outbound IP ranges](https://render.com/docs/outbound-ip-addresses) from **Connect → Outbound** into the Atlas project's network access list. Restrict access to those ranges. If the initial startup ran before Atlas allowed the connection, redeploy after the rule takes effect.
4. Render generates the session secret and two demo passwords. The first successful seed records completion in `demo_setup`. Later starts keep accounts and appointments intact. Changing the environment passwords alone will not replace existing hashes. Use the same demo emails as above with the hosted passwords, viewed privately under Environment.
5. Check that `/healthz` returns HTTP 200 with `{"ready":true}`, then verify the six doctors, login, booking, cancellation and both dashboards at the public HTTPS URL. The blueprint uses manual deployments for later code changes.

The [free service](https://render.com/docs/free) sleeps after 15 idle minutes and may need around a minute to wake. Open it before the interview. Stay within free quotas. Only use fictional data. Do not use this demo seed for real patients.

### Limitations

- The schedule repeats weekly, with no breaks, holidays or overnight shifts. Concurrent schedule edits and bookings are separate operations. A booking already being processed may use the previous schedule.
- Availability is refreshed on request. There is no live push. The small directory performs per-doctor lookups and appointment history is unpaginated.
- This demo omits password recovery, email verification and clinical records. It is unsuitable for real patient data. A production version would also need individual account provisioning, monitoring, backups and a privacy review.
- Next improvements would include date exceptions, paginated history, a single batched availability query and stronger coordination for schedule changes.

## AI disclosure

OpenAI Codex assisted with planning, code, tests, troubleshooting, UI review and documentation. Image generation produced the fictional doctor portraits and calendar art. Checks included the real MongoDB race test, a production build and a separate headless Chrome walkthrough using fictional accounts. The temporary browser harness is outside the committed test suite. Review [the interview guide](INTERVIEW_PREPARATION.md) before presenting and see [the progress log](PROGRESS.md) for the development record.
