# Caretime interview preparation

Use this guide to practise in your own words. Open the project, trace a request, and change one small feature by hand. For the live change, close AI tools and use the documentation allowed by the interviewer.

## The one-minute explanation

Caretime is a single application for a fictional clinic. A patient can find a doctor, choose a free half-hour, and book or cancel. A doctor controls working hours and records completed visits. React draws the screens, Express receives requests and MongoDB stores the data. The server identifies the user from a session cookie. It checks who owns each appointment and whether the time is valid. MongoDB makes sure two patients cannot hold the same doctor and start time.

Draw this on paper from memory.

```text
React form → fetch /api → Express middleware → route → controller
                                                       ↓
                                              slot service or model
                                                       ↓
React state ← JSON response ← controller or error handler ← MongoDB
```

During development Vite serves React and proxies API calls. After the build, Express serves both the files in dist and the API. There is one backend and one database.

## Code tour

| File | Why it exists |
| --- | --- |
| `package.json` and `package-lock.json` | List scripts and package requirements, then lock exact resolved versions for npm ci |
| `.env.example` and `.gitignore` | Show configuration names and keep local secrets, dependencies and build output out of Git |
| `scripts/setup.js` | Generates random secret values once. Leaves an existing .env alone |
| `scripts/seed.js` | Upserts fictional accounts and profiles, sets default schedules on first insert and adds a past visit |
| `vite.config.js` | Enables React and Tailwind, forwards /api and sets Vitest worker options |
| `index.html` | Provides the root element and loads the React entry |
| `client/main.jsx` | Restores the session, chooses the page by role, owns sign-in, the selected doctor, logout and notifications |
| `client/api.js` | Sends JSON, reports errors and provides useResource for loading, failure and reload states |
| `client/dates.js` | Formats India dates and times and computes date shortcuts |
| `client/components/Common.jsx` | Shared loading and error UI, native dialog and portrait selection |
| `client/components/Auth.jsx` | One form switches between registration and login |
| `client/components/Directory.jsx` | Filters and sorts public doctor profiles and opens the booking dialog |
| `client/components/Booking.jsx` | Loads available times for one day, saves selection through login and asks for confirmation |
| `client/components/Appointments.jsx` | Groups visits into three tabs and asks for confirmation before cancellation or completion |
| `client/components/Hours.jsx` | Loads the doctor's saved hours, edits weekdays and submits the full weekly schedule |
| `client/style.css` and `public/` | Define shared styling, responsive behavior, logo and local artwork |
| `server/index.js` | Reads environment settings, waits for MongoDB and starts listening |
| `server/app.js` | Creates Express, installs headers, JSON parsing, session storage, routes, static serving and error handling. Tests can create the app separately |
| `server/config/database.js` | Connects Mongoose and waits for all model indexes |
| `server/routes/auth.js` | Maps authentication endpoints and limits failed login and registration attempts |
| `server/routes/scheduling.js` | Maps doctor, availability and appointment URLs and applies role checks |
| `server/controllers/auth.js` | Validates credentials, hashes or compares passwords and starts or destroys sessions |
| `server/controllers/doctors.js` | Builds public profiles, loads free slots and reads or edits the signed-in doctor's hours |
| `server/controllers/appointments.js` | Books visits, limits lists to the owner and updates eligible visits atomically |
| `server/services/slots.js` | Defines schedule and time validation, IST conversion, full intervals and free-slot calculation |
| `server/middleware/auth.js` | Requires a session and optionally a specific role |
| `server/middleware/errors.js` | Translates validation, duplicate key, application and unexpected errors into JSON |
| `server/models/User.js` | Shared login identity and role. Hides the password hash by default |
| `server/models/Doctor.js` | Public specialty, experience and portrait for one doctor user |
| `server/models/Availability.js` | One weekly schedule for one doctor user |
| `server/models/Appointment.js` | Patient and doctor references, time, status and indexes |
| `tests/appointments.test.js` | Starts a separate real database, creates independent sessions and checks accepted and rejected requests |
| `README.md` and `PROGRESS.md` | Explain how to run the project and where to resume work |

## Follow a sign-in

1. Get the email and password from the form. The browser sends JSON over the same origin. The login URL is `POST /api/auth/login`.
2. Express parses JSON. The controller validates the input and normalizes the email. A login query explicitly selects the hidden password hash. bcrypt compares the submitted password with that hash.
3. Registration also requires a name. The server hashes the password with a work factor of 12. It sets the patient role itself. A caller cannot register as a doctor. Duplicate emails result in 409.
4. Both paths regenerate the session ID, save id, name and role in a MongoDB-backed session, and send a signed session identifier in an HttpOnly cookie. The response contains safe identity fields.
5. On a refresh, React calls `GET /api/auth/me`. The browser includes the cookie automatically. Anonymous users receive null. Logout destroys the session and clears the cookie.

**Authentication** asks who made the request. **Authorization** asks what that person may do. A signed-in patient still cannot edit a doctor's hours. Even a valid patient role cannot cancel somebody else's appointment. The update must match the visit ID and the authenticated owner together.

The cookie is SameSite=Lax. Production adds Secure and assumes HTTPS behind one trusted proxy. Local HTTP uses a non-Secure cookie. The browser cannot read an HttpOnly cookie through ordinary client JavaScript. JSON-only writes and the same-origin setup limit cross-site form submissions. Keep patient information out of logs and never reveal .env while screen sharing.

## Follow a booking from click to database

1. The directory receives a profile from `GET /api/doctors`. Its id is the doctor's **User** id. Clicking **Book appointment** stores that profile in App.
2. Booking starts on the next available day when known. For example, it calls `GET /api/doctors/<id>/slots?date=2030-06-03`. Changing the day changes the request path. The loading hook ignores stale responses.
3. The server finds the doctor's weekly schedule. Monday is 1. An opening time of 09:00 and closing time of 10:00 generate 09:00 and 09:30. A 10:00 start would end too late.
4. The service uses the fixed UTC+05:30 offset for India. It filters elapsed times and slots already booked for that doctor's local day. The client renders returned UTC instants in Asia/Kolkata.
5. Selecting a time opens a summary. If needed, login opens above it. The user still has to confirm. The POST body contains doctorId and startsAt. The patient ID comes from the session.
6. The patient guard runs. The controller validates the input, loads the schedule again and verifies the exact instant against workingSlots. A manually crafted request cannot bypass this.
7. Mongoose inserts the appointment with status booked. MongoDB evaluates the unique index. A successful write returns 201. React opens My appointments. A conflict returns 409 and the dialog reloads slots.

### Explain the race without jargon

Imagine Alice and Bob both opened the 09:00 slot before either confirmed. Checking availability again can still give both people a yes. The database is where the two writes meet.

| Moment | Alice | Bob |
| --- | --- | --- |
| 1 | Sees the slot | Sees the same slot |
| 2 | Passes server checks | Passes server checks |
| 3 | Inserts a booked row | Tries to insert the same doctor and time |
| 4 | Receives 201 | Receives 409 in this example |

Either person may win. The two fields form a compound key. A partial condition includes only records whose status is booked. Cancelling changes the status and releases the key. The original record survives, and a later booking gets its own ID. Completion cannot happen before the visit starts. The past-time check prevents a completed time from being booked again.

**Important detail** — A unique start time alone would allow 09:00 and 09:15 to overlap. The server restricts starts to a fixed half-hour grid and checks the entire interval. Changing the duration would require revisiting the grid and existing reservations.

## Data and API design

- User is the common identity. Email is unique. A Doctor profile and an Availability record each have a unique doctorId pointing to a user. A patient needs neither record.
- An appointment points to two users. Mongoose populate replaces those references with small objects containing the id and name when listing appointments. Separate indexes support patient history and filtering by doctor, status and time.
- The signed-in role chooses the list filter. A patient list uses patientId. A doctor list uses doctorId. Neither comes from a query parameter.
- GET reads data. POST creates an account, a session or a booking. PUT replaces the editable weekly schedule. PATCH changes only the status via a named action. History is retained. Cancellation and completion each use one conditional database update.
- A JSON error has the field `error`. Use 400 for invalid data, 401 for missing identity or invalid credentials, 403 for a disallowed role, 404 for a missing or ineligible target, 409 for a duplicate, 415 for a wrong content type, 429 for throttling and 500 for unexpected problems. A generic 404 avoids revealing whether another user's visit exists.
- Public directory results include next availability. Private appointment names and schedules remain behind role checks. See the README for request examples.

## Test strategy

Run `npm.cmd test -- --reporter=verbose`. Open the simultaneous patients test. It creates independent Supertest agents through real login so each has a separate cookie jar. `Promise.all` starts both requests together and waits for both. Sorting statuses removes dependence on the winner. The test expects 201 and 409 and queries MongoDB for exactly one booked row for the same doctor and time.

A temporary mongod runs on a separate port. Model initialization installs the real indexes. Setup resets appointments and hours between cases, and teardown closes the session store, Mongoose connection and temporary process. The suite never uses the demo database URI. Some tests send malformed or forbidden requests directly because a disabled button alone proves nothing about the API.

The browser walkthrough also checked search, booking through login, cancellation, completion, working hours and mobile signup. The initial test assumed a refresh kept the appointment tab open. Looking at the screenshot showed the session persisted and the patient home screen reopened. The test was corrected to navigate to My appointments. Vitest also needed the thread pool after a worker exited during the first run.

## Choices and alternatives

React state is enough for a few related views. A router would make sense if each view needed a shareable URL. Express keeps the HTTP flow visible. A larger project could benefit from a framework with more conventions. MongoDB supports the partial unique index directly. PostgreSQL could also use a partial unique index and would offer relational constraints. Server sessions simplify explicit logout. Token-based access would need a plan for invalidating credentials. JavaScript keeps a single language across the stack. TypeScript could add compile-time checks but would still need runtime request validation.

## Deployment and troubleshooting

[Caretime is hosted on Render](https://caretime-shivansh3187.onrender.com/) with a dedicated MongoDB Atlas database. Both services are in Singapore. Render builds React with Vite, runs the guarded demo seed and starts Express. The server listens on the port Render supplies and serves the client from dist. HTTPS terminates at the trusted proxy. The app keeps sessions and visits in MongoDB so they survive service restarts. The Render Environment page holds private values. Deployments are manual.

The first build passed, but the server stopped because the Atlas connection had not been configured. After the private settings were saved, the updated commit passed Render's health check. The public /healthz endpoint returned HTTP 200, six doctors loaded and both roles could sign in and see the same seeded visit. The full booking and cancellation walkthrough used an isolated local database. Open the hosted app before the interview so the free service has time to wake up.

| Symptom | First checks |
| --- | --- |
| Cannot connect on port 3000 | Check the terminal, PORT and whether another server already owns that port |
| MongoDB selection timeout | Check Get-Service MongoDB, the URI, database access and network restrictions |
| Blank page or stale layout | Run the build again, confirm dist exists, check the browser console and Network panel |
| Login succeeds then disappears | Check Set-Cookie and the next request's cookie, HTTPS, proxy trust and consistency of host names |
| Missing slot | Check the IST date, weekday, complete interval, existing booking and current time |
| Duplicate booking unexpectedly succeeds | Inspect the actual database indexes, status and normalized UTC timestamps, then rerun the race test |
| Test binary download fails | Set MONGOMS_SYSTEM_BINARY to the installed mongod.exe and run the test again |
| No Mark completed button | Open the assigned doctor's Past tab. Only started, still-booked visits qualify |

## 30 interview questions and answers

1. **What problem does the app solve?** It lets a patient find and reserve a real opening in a fictional doctor's weekly schedule.
2. **Why use a monolith?** One server handles the web build, sessions and API. This keeps local setup and deployment simple.
3. **What does Vite do?** It supplies a development server, updates edited components and creates optimized static assets for Express.
4. **Why use Tailwind and CSS together?** Utilities handle repeated layouts. CSS keeps shared visual rules such as the booking card and responsive header in one place.
5. **What causes a React update?** State changes trigger a render. Choosing a doctor sets the booking state and mounts the dialog.
6. **How does the client avoid showing yesterday's response after changing dates?** The effect cleans up its active flag and the hook checks which path and reload number produced the data.
7. **Why separate app.js and index.js?** Tests can supply a temporary database and use the same Express app without starting the normal server.
8. **How are roles assigned?** Normal registration always creates a patient. The seed creates doctor users with profiles and schedules.
9. **Why hash passwords?** Login can verify a password without storing it in readable form. bcrypt includes a salt and adjustable work factor.
10. **Why is password length checked in bytes?** bcrypt has a 72-byte input limit. Some characters occupy several bytes.
11. **What is inside the browser cookie?** A signed session identifier. The role and user ID are stored server-side.
12. **Why regenerate the session at login?** A fresh identifier replaces the previous session when the user becomes authenticated.
13. **What happens when a patient guesses another booking ID?** The ownership filter fails and the endpoint returns 404.
14. **What is the difference between 401 and 403?** A 401 asks for valid authentication. A 403 means the authenticated role cannot perform the action.
15. **Why keep doctor details separate from login details?** Patient accounts stay small and public profiles can be returned without password or email fields.
16. **Where is the relationship between the two users?** Each appointment contains one patientId and one doctorId, both referencing users.
17. **Why store UTC?** It represents a specific instant consistently. Formatting in IST gives everyone the clinic's clock time.
18. **How many slots fit from 09:00 to 10:30?** Three. The starts are 09:00, 09:30 and 10:00.
19. **Can a patient book 09:10?** No. That exact instant is absent from the server's generated half-hour starts.
20. **Why can a read followed by a write fail under concurrency?** A second request can read the same free state before the first write finishes.
21. **What is a compound index?** It uses multiple fields as one key. The doctor and start time together identify this slot.
22. **What does partial mean here?** Only booked rows participate in the uniqueness rule. Historical rows can share the same pair.
23. **Why return 409?** The requested state conflicts with an existing active booking. The user can pick another time.
24. **Why avoid deleting appointments?** Keeping cancelled rows preserves history and helps explain why a slot became free again.
25. **Can two clicks cancel the same visit twice?** The conditional update requires booked status. After one succeeds the next one no longer matches.
26. **Why use separate Supertest agents?** Each keeps its own session, so the test actually represents different patients.
27. **Why use a real temporary database?** A mocked insert cannot prove MongoDB created and enforced the production index.
28. **What would you improve first for a larger clinic?** Batch the directory's per-doctor lookups, paginate history and add date exceptions to schedules.
29. **What happens if hours change while someone is booking?** The server reloads hours on confirmation. A simultaneous edit can still happen between that read and the insert. A future design could serialize those operations per doctor.
30. **Where did AI help and how did you check it?** Codex assisted with implementation, tests, docs and artwork. Explain the worker failure, the refreshed-screen assumption, the real index test and what you personally reviewed. Be precise about which checks you repeated yourself.

## 10 live coding exercises

1. **Add a specialty.** Change a seeded profile in scripts/seed.js, reseed and confirm the filter options are derived from the data.
2. **Show the duration on doctor cards.** Edit DoctorCard in Directory.jsx. Check the narrow layout and keep the value consistent with Booking.
3. **Add a 24-hour time format.** Change clock in dates.js and verify both the booking summary and appointment list.
4. **Add a minimum booking notice of one hour.** Use one helper for the cutoff in checkBooking and freeSlots. Test both sides of the boundary.
5. **Limit booking to 30 days ahead.** Validate the IST day in the API and set the input maximum. Test the final allowed day and the next one.
6. **Require two hours' notice for cancellation.** Change the update predicate in transition and the patient button condition. Test with a visit starting in one hour.
7. **Show tab counts.** Reuse category in Appointments.jsx and count only the visits already returned for that user.
8. **Show a doctor's earliest opening first by default.** Initialize sort to soon. Check the positions of doctors with no available preview.
9. **Add a filter for today's doctor visits.** Compare dayKey(startsAt) with dayKey() after the owner-scoped list is returned. Include a near-midnight test.
10. **Prove two doctors can accept the same time.** Give the second doctor a schedule in the test setup. Send requests with different doctor IDs and confirm both return 201.

Practise one exercise at a time. State the behavior, identify whether the change belongs on the server, update or add a test, then demonstrate it. For a business rule, try a direct API call that bypasses the UI.

## Five-minute demonstration

Before the call, start MongoDB and the app. Check both logins privately. Keep two separate browser profiles ready so the sessions stay separate. Confirm that Dr. Rao has a past booked example. If you already completed it, seed a fresh local demo database. Close .env and disable AI suggestions before screen sharing.

| Time | Show and explain |
| --- | --- |
| 0:00–0:40 | Introduce the fictional clinic. Filter by Cardiology and open Dr. Ananya Rao. Explain IST and 30-minute intervals |
| 0:40–1:30 | Choose a future day and time. Sign in as Riya, confirm and show the appointment under Upcoming |
| 1:30–2:20 | In the second profile, log in as Dr. Rao. Show the same visit. Open Working hours and save a small change that leaves the chosen time available |
| 2:20–3:00 | Open Past as the doctor. Mark the seeded visit completed. Explain why the new future visit has no completion button |
| 3:00–3:45 | As Riya, cancel the new booking, show Cancelled, then reopen the date to show the released slot |
| 3:45–4:30 | Open Appointment.js and explain the partial unique index. Show the Promise.all test and its status and database assertions |
| 4:30–5:00 | Summarize ownership checks, disclose AI assistance and describe one limitation and a concrete improvement |
