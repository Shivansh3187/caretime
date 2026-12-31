# Caretime development log

Read from the bottom for the latest handoff. Each checkpoint supersedes the previous pending list.

## 01 · Scope and setup

- Completed — Reviewed the two assignment pages and the pasted implementation brief. Confirmed Node 24 and a local MongoDB 9 executable.
- Pending — Project setup, persistence and seed, authentication, availability, appointments, tests, both interfaces, browser verification, documentation and interview preparation.
- Known issues — MongoDB is outside PATH. Check its Windows service before starting another instance.
- Next — Install dependencies and configure a single Express application serving React and the API.

## 02 · Persistence and configuration

- Completed — Added project scripts, environment generator, four models and index initialization. Verified Git ignores .env. The MongoDB service is running.
- Pending — Seed, sessions, scheduling API, tests, UI, verification and guides.
- Known issues — Initial npm access was blocked. Retried with registry access. Index behavior still needs a real database test.
- Next — Create repeatable fictional accounts and check the local database connection.

## 03 · Fictional demo data

- Completed — Created six doctor profiles with generated portraits, weekly schedules, two patients and a past visit for completion. Ran the seed against local MongoDB.
- Pending — Session API, working hours, bookings, tests, frontend, verification and guides.
- Known issues — Demo users share a password within each role. Only run the seed locally.
- Next — Add sign-in and authorization middleware.

## 04 · Session authentication

- Completed — Added patient registration, login, session lookup, logout, rate limits, cookie settings, request validation, role guards and JSON errors. Dependencies installed and reseeding succeeded.
- Pending — Scheduling routes and controllers, integration tests, UI, verification and guides.
- Known issues — Express imports the scheduling router which has yet to be added. Authentication awaits integration testing.
- Next — Build the shared IST slot generator and doctor endpoints.

## 05 · Doctor availability

- Completed — Implemented doctor directory, specialty filter, next available time, date-specific slots and doctor-owned weekly hours. Slot generation uses IST and a fixed half-hour grid.
- Pending — Booking and status transitions, routing, tests, UI, verification and guides.
- Known issues — One daily time range applies to all selected weekdays. Changing hours keeps existing bookings.
- Next — Connect routes and enforce ownership for every appointment transition.

## 06 · Appointment lifecycle

- Completed — Wired API routes, session-scoped lists, validated booking, atomic cancellation and completion. A doctor can complete a visit once it starts. Only future visits can be cancelled.
- Pending — Isolated API tests, directory and booking UI, dashboards, browser and build checks, documentation.
- Known issues — Concurrency and session behavior have not yet been verified.
- Next — Use Vitest with independent Supertest sessions and real MongoDB indexes.

## 07 · Isolated API suite

- Completed — All 13 Vitest and Supertest tests passed with the thread pool, including two authenticated patients racing for one slot. Confirmed one 201, one 409 and one active booking.
- Pending — React views, production build, browser verification and guides.
- Known issues — The initial fork worker exited unexpectedly. Configured threads and verified a verbose run exited 0. The test runner warns that it uses installed MongoDB 9.0.4 instead of its default 8.2.11.
- Next — Build the visitor directory, sign-in flow and booking interface.

## 08 · Client sign-in forms

- Completed — Created React registration and login dialogs, shared API and loading helpers, modal controls and India time formatting.
- Pending — Directory, app navigation, booking, dashboards, styling, verification and guides.
- Known issues — UI components are not mounted yet.
- Next — Wire navigation and searchable doctor cards.

## 09 · Doctor directory

- Completed — Added responsive navigation, specialty and text filters, sort options, next availability, patient and doctor sign-in routing, and local artwork.
- Pending — Booking, dashboard actions, hours form, styling, build, browser and guides.
- Known issues — The entry point still imports the remaining views. Build verification is pending.
- Next — Create the date picker, time selection and booking confirmation.

## 10 · Patient booking

- Completed — Added date shortcuts and calendar input, live slot retrieval, login with selection retained, explicit confirmation and refresh after conflicts.
- Pending — Patient and doctor appointment views, hours editor, styling, build, browser and guides.
- Known issues — Availability can change between selection and confirmation. The server makes the final decision.
- Next — Build the shared appointment list and action confirmations.

## 11 · Patient and doctor dashboards

- Completed — Added upcoming, past and cancelled tabs, status badges, confirmation dialogs and role-specific actions. Lists reload after actions and window focus.
- Pending — Working hours form, styling, build, browser checks and guides.
- Known issues — Started visits appear under Past. The interface updates time categories every 15 seconds.
- Next — Add schedule controls and finish responsive styles.

## 12 · Working hours editor

- Completed — Added weekday switches, 30-minute opening and closing selectors, save feedback and a warning for all days closed.
- Pending — Responsive styles, build, local run, workflow verification and guides.
- Known issues — No UI checks performed yet.
- Next — Build and exercise the full application.

## 13 · Responsive interface

- Completed — Styled navigation, directory, booking dialogs, appointment lists, badges, notifications and schedule settings with Tailwind and CSS.
- Pending — Build, run, inspect desktop and mobile, verify both roles and write guides.
- Known issues — Browser rendering has not yet been inspected.
- Next — Run the production build and serve it from Express.

## 14 · Build and browser verification

- Completed — Built dist, started Express at http://127.0.0.1:3000 and checked the six-doctor API. A temporary headless Chrome test used isolated MongoDB and passed filtering, login during booking, confirmation, session restore, cancellation, completion, saved hours and mobile signup. Checked widths 320, 390, 768, 1024 and 1280 and inspected desktop, mobile and dialog screenshots.
- Pending — README, interview preparation, final consistency review.
- Known issues — Refresh returns patients to the directory and doctors to appointments. Corrected the temporary test to open My appointments after refresh. The browser harness is local only.
- Next — Document setup, API contracts and interview walkthrough.

## 15 · README

- Completed — Documented Windows setup, credentials, stack, project layout, relationships, indexes, endpoint contracts and examples, authentication, testing, limitations, deployment considerations and AI usage. npm ci dry-run succeeded.
- Pending — Interview preparation and final checks.
- Known issues — Deployment is optional and was not attempted. Local credentials are for fictional use only.
- Next — Write the interview guide and verify its required sections.

## 16 · Interview preparation

- Completed — Added file-by-file tour, request flows, data and race explanation, testing, debugging, trade-offs, 30 Q&As, 10 practice changes and a timed five-minute demo.
- Pending — Final test, documentation count and secret exclusion checks.
- Known issues — The browser walkthrough used a temporary test harness. npm test runs the API suite only.
- Next — Confirm the repository contents, final test result and running local app.

## 17 · Final handoff

- Completed — Final npm.cmd test passed all 13 cases and npm.cmd run build exited 0. HTTP 200 and six doctor profiles verified at http://127.0.0.1:3000. Confirmed 30 interview answers and 10 practice changes. Git excludes .env, dist and tmp. Checked all 40 candidate files for the generated secret and demo passwords with no matches.
- Pending — No required local implementation work remains. Publishing and deployment were not authorized or performed.
- Known issues — Schedules use one daily range, edits can race with in-flight bookings and the directory has no live updates. The demo uses fictional data only. See README for details.
- Next — Open http://127.0.0.1:3000 or run npm.cmd start from the project folder if stopped. Use README for private logins, INTERVIEW_PREPARATION.md to rehearse and npm.cmd test after changes.

## 18 · Hosting configuration

- Completed — Added a Render free web service blueprint and a database readiness check at /healthz. The build explicitly installs the Vite dev dependencies. Secrets stay outside the source.
- Pending — Cloud-safe demo initialization, verification, repository choice, service authentication and deployment.
- Known issues — No Git remote or connected cloud provider was found. The current seed refuses production.
- Next — Limit hosted initialization to an explicitly enabled, separate demo database.

## 19 · Hosted demo initialization

- Completed — Added an explicit production guard for the caretime_demo database and a seed completion record. Restarts skip demo initialization once it succeeds.
- Pending — Verify deployment startup, HTTPS cookies, restart behavior and API tests. Connect hosting accounts and publish once authorized.
- Known issues — Hosted credentials are different from the local demo credentials. Only the initial seed reads generated demo passwords.
- Next — Exercise the hosted settings with an isolated database.

## 20 · Deployment checks

- Completed — 15 tests passed and the production bundle built. Verified /healthz, production seed rejection for other databases, preservation across repeated startup, and Secure cookies with a simulated HTTPS proxy.
- Pending — Configure an authorized source repository, connect Render and Atlas, deploy and check the actual public URL.
- Known issues — No live URL yet. Cloud configuration and provider access still need verification.
- Next — Document the hosted setup and check provider availability.

## 21 · Deployment handoff

- Completed — Updated README with the hosted demo steps and opened the Render and MongoDB sign-in pages in Chrome. Confirmed .env is still ignored.
- Pending — Obtain hosting access and the GitHub repository decision, then provision the free database and service, limit network access and verify the live HTTPS site.
- Known issues — Both dashboards requested sign-in. No remote, cloud resources or live URL have been created.
- Next — After access is connected, use render.yaml with the dedicated Atlas database and verify /healthz, /api/doctors and both sign-ins.

## 22 · Public repository

- Completed — Created the public repository https://github.com/Shivansh3187/caretime as requested and made the clone instructions portable.
- Pending — Check source for secrets, publish the first commit, provision the free web and database services and verify the link.
- Known issues — Hosting connections still need to be checked after sign-in.
- Next — Push only the reviewed application files and configure the hosting services.

## 23 · First public push

- Completed — Scanned all 41 staged files for local secrets then published main to https://github.com/Shivansh3187/caretime. Initial commit 5a64d8f excludes .env.
- Pending — Provision free cloud resources, configure access and verify live deployment.
- Known issues — The public source URL is available. The app still needs hosting.
- Next — Check the signed-in Render and MongoDB dashboards.

## 24 · Isolated cloud database

- Completed — Created Caretime Demo in Atlas and started its free Singapore cluster. Kept the existing paused project untouched and disabled automatic network setup and sample data.
- Pending — Scoped database access, Render web service, network allowlist and public verification.
- Known issues — Atlas is still provisioning. No external database access has been configured yet.
- Next — Create the limited database user and configure the free web service.

## 25 · Database user and web service settings

- Completed — Confirmed the Singapore Atlas cluster is active. Created caretime_app with readWrite on caretime_demo only. Connected the public GitHub source in Render and selected Singapore and the $0 monthly plan.
- Pending — Create the Render service, authorize just its outbound IPs in Atlas, supply its database URI and check the public app.
- Known issues — Atlas requires a network rule before it shows the driver URI. Render displays its IPs after the service exists.
- Next — Obtain the Render service outbound addresses and apply the scoped network settings.

## 26 · Free web service created

- Completed — Created caretime-shivansh3187 on Render Free in Singapore with /healthz, manual deployment and the reviewed build and start commands. Identified both outbound ranges.
- Pending — Update affected dependencies, configure approved hosted credentials and Atlas access, redeploy and verify the URL.
- Known issues — Automatic approval review blocked entry of generated credentials into Render pending explicit approval. The initial build also reported three critical npm audit findings. The database URI is not configured.
- Next — Update MongoDB adapters and run audit, tests and production build before redeploying.

## 27 · Dependency remediation

- Completed — Updated connect-mongo and the temporary MongoDB runner to use MongoDB driver 7.10.1. npm audit now reports zero vulnerabilities. All 15 integration tests passed and Vite built successfully.
- Pending — Apply approved Atlas network rules and private Render settings, deploy the updated main branch and verify the live application.
- Known issues — Render cannot start the app without Atlas connectivity and the hosted secrets. No new credentials were committed.
- Next — Use the two Render Singapore outbound ranges in the isolated Atlas project once approved, then add private service settings and deploy the latest commit.

## 28 · Atlas network access

- Completed — After user approval, added and verified only the two Render Singapore outbound CIDRs in Caretime Demo. Both show Active. Confirmed the Atlas driver host.
- Pending — Configure the four approved private Render settings, deploy updated main and verify both roles over HTTPS.
- Known issues — The previous service start failed safely before database initialization.
- Next — Set environment values and build the latest commit.

## 29 · Private settings and deployment

- Completed — Restored the interrupted session, refreshed the app-only database credential and saved the four approved variables privately in Render. Started a manual deployment of a370d50.
- Pending — Verify public health, directory and sign-ins for both roles. Resolve the additional network rule if approved.
- Known issues — The Atlas list changed after checkpoint 28. Requested a separate review of the additional rule. Render is checking readiness.
- Next — Check the public HTTPS endpoints and both demo logins.

## 30 · Hosted verification

- Completed — Render marked a370d50 Live. The public HTTPS health endpoint returned 200 and ready=true. Verified six doctors and signed in as patient and doctor, checked the same past visit and the hours editor, then logged out. Added the live link and updated the interview guide.
- Pending — No remaining deployment steps. A separate network access review is pending.
- Known issues — Free service can sleep after inactivity. Full booking mutations were tested locally so the public demo visit remains available.
- Next — Open https://caretime-shivansh3187.onrender.com/ before the interview. Retrieve the two hosted demo passwords privately from the service Environment page.
