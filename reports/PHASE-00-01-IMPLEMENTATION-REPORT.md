# MDH Phase 00/01 implementation report

**MDH_DOCKER_PROTOTYPE_LOCAL_READY**  
**Date:** 26 November 2026, Asia/Kolkata  
**Workspace:** C:\Users\rough\Documents\Codex\MDH-CRM  
**Verified preview:** http://127.0.0.1:8180/prototype/

The existing prototype runs locally in Docker. The integration QA gate passed. Full Phase 01 UI completion and independent QA are future work.

## Technical readiness and source integrity

| Check | Status | Evidence |
|---|---|---|
| Original handoff and prototype | PASS | All 43 SHA-256 manifest entries match. All 44 archived files, including the manifest, match the owner-supplied master ZIP byte for byte after implementation. |
| Windows Docker Desktop and Compose | PASS | Linux engine 29.8.0, Compose v5.5.1. Project mdh-crm, PHP 8.3.37, Apache 2.4.71, Composer 2.10.2, PDO MySQL enabled. |
| Runtime and ports | PASS | app, db and db-test running and healthy. Port 8180 is bound only to 127.0.0.1. Both MySQL 8.0.46 instances have no host port bindings. Ports 8080 and 8081 were already occupied. |
| Apache serving and networking | PASS | HTTP 200 for the prototype and its assets. Served HTML matches the working copy. Its Windows bind mount is read-only. Private source, environment and test paths are unavailable over HTTP. PDO connects from PHP through the dev Compose network. |
| Database isolation | PASS | Separate MySQL instances, schemas, application credentials and persistent named volumes. Distinct server UUIDs. Cross-schema probes rejected in both directions. The internal test network contains only db-test. |
| Initial schema per instance | PASS | 34 tables, 47 foreign keys, 88 secondary indexes, of which 15 are unique. Verified booking/customer, payment/booking, vehicle/driver and role/permission relationships, activity log and booking sequence structures. |
| Decimal columns | PASS | 13 monetary amount, price, cost, total or rate columns verified as DECIMAL(12,2). The supplied extra_km_rate is DECIMAL(10,2), preserving two decimals. Review that narrower range during Phase 02 if the original database README statement is intended to cover every rate. |
| Reference data and SQL rerun | PASS | Each instance has 6 roles, 33 permissions, 50 lookup options and 108 role-permission rows. Counts remained stable on repeated schema and seed application. |
| Restart persistence | PASS | Restarted both MDH database containers separately and rechecked health and reference counts. Both preserved their data. |
| Optional Adminer | NOT RUN | The direct SQL verifier covered this scope. Adminer was omitted. |
| Backup/restore, migration runner and application integrity | NOT RUN | Container restart establishes persistence. It does not test backup restore, the production migration ledger, concurrent ID allocation, transaction correctness, or financial reconciliation. |

The supplied SQL hard-codes CREATE DATABASE and USE mdh_booking. The local verification helper checks the exact preamble and removes only those directives in memory. Compose supplies the schema, and the helper checks the schema and restricted identity before running SQL. The original migration and seed remain preserved.

Evidence: evidence/runtime.txt, evidence/database.txt, evidence/sources.txt. Reproduction commands are in ../README.md.

## Prototype corrections and browser QA

The unmodified baseline ran from the same Docker endpoint before edits. Eight cases reproduced defects: fixed dashboard date, mobile drawer left open, draft reopening as Inquiry, inactive categories remaining visible as collapsed headers, whitespace-only saves, unfiltered CSV, a crash on corrupt storage, and ambiguous credit presentation. The original dirty-cancellation confirmation passed. Captured evidence: evidence/baseline.json.

- Drafts retain their explicit state on reopen. Staff choose a lifecycle status when completing a draft.
- Category changes update visible services and preserve hidden values. Staff can re-enable optional services and see a retention notice.
- Register, follow-up and account CSV exports use their displayed filters. Reports exports the full synthetic set.
- Dashboard date boundaries use Asia/Kolkata. Amounts use integer paise for due and credit, with positive dues summed individually on the dashboard.
- Invalid required fields and date/reason errors have inline feedback. The optional source stays empty on new records.
- A corrupt read shows a recoverable state. Failed browser writes leave unsaved values open. Existing unsaved-change confirmation now covers changes made with the service controls.
- The mobile drawer supports Escape and returns focus. Tables scroll within their own region. Compact calendar cells show trip counts, with full linked names below. Desktop dashboard amounts stay on one line for the verified fixtures.
- Bootstrap 5.3.3 is now local, with the original distribution hash checked and MIT license included. Clean pages request only the local prototype assets.

**Final regression: 22 PASS, 0 FAIL, 0 BLOCKED.** The Edge run used Playwright 1.65.2 and Chromium engine 158.0.4370.33. Each case used a fresh browser context with synthetic data. Responsive checks used emulated CSS viewports. Physical devices, Safari and Firefox are NOT RUN.

| Test group | Status | Coverage |
|---|---|---|
| Six category cases | PASS (6) | Cab Only, Hotel Only, Tour Package, Full Kerala Package, Activity / Experience and Custom Package. Create, service sections, pax, amount, reload, edit, stable demo ID and persisted changes. |
| Functional cases | PASS (10) | Draft filter and completion, service retention, validation and focus, find/filter/CSV, malformed read/reset, failed write/retry, cancel/new/nav dirty guards, balance/credit, Kolkata date boundary, linked modules and reset. |
| Responsive cases | PASS (6) | 360, 390, 768, 1024, 1366 and 1440 CSS px. Dashboard amounts, page overflow, booking editor and table, navigation and calendar. Narrow layouts also exercised keyboard open/close, visible focus and the header booking action. |
| Browser health | PASS | No console errors, unhandled exceptions or failed requests in the final browser cases. |
| Visual review | PASS | Reviewed desktop dashboard, mobile editor and calendar, and tablet calendar. Corrected wrapped dashboard amounts and narrow calendar event labels found in screenshot review. |
| JavaScript syntax | PASS | node --check prototype/assets/prototype.js. |

Case-level results: evidence/browser.json and evidence/browser-final.txt. Screenshots: evidence/desktop-dashboard.png, evidence/mobile-booking.png, evidence/mobile-calendar.png and evidence/tablet-calendar.png.

## Remaining Phase 01 gaps and next checkpoint

| Area | Current gap | Next approved increment |
|---|---|---|
| Booking editor | Single service rows and itinerary text field. Some approved category-specific confirmation fields, status requirements, duplicate suggestions and save variants are absent. | Repeatable allocations, itinerary days/stops, category validation and explicit draft/confirm flows scored against docs/02. |
| Register and customers | Search, type/status filters and basic directory work. Date/source/consultant/payment filters, pagination and full customer history are absent. | Complete linked register and customer views with synthetic fixtures. |
| Calendar and follow-up | Month view shows travel starts. General Week/Day/Agenda views, event filtering, linked event automation and reminder rules are absent. | Add mock linked events, explicit follow-up states and calendar controls. |
| Accounts and reporting | Amount, net paid and balance demos. No editable charge lines, receipts/refunds, expense model or reconciliation. | Demonstrate approved flows on synthetic data. Keep authoritative ledger for its original milestone. |
| Operations, communications and admin | Fleet, drivers, hotels, packages, activities, itineraries, templates and staff are mainly placeholders. No operational permissions, PDFs, SMTP or delivery. | Add approved previews, empty/error states and communication safeguards for UI review. |
| Application backend | Browser storage only. Authoritative IDs, APIs, migration runner, authentication, permissions and payment processing were outside approved scope. | Separate Phase 02+ milestones and approval. |

No execution blocker remains for the approved local scope. The recommended next step is an independent read-only Antigravity audit using a Gemini Pro-class model with High reasoning, followed by owner review of the remaining Phase 01 booking editor work. See ANTIGRAVITY-NEXT-TASK.md and ../ROADMAP.md. No next milestone was started.

## Changed files and Git

The Git repository is on main with no baseline commit, staged changes or configured remote. The additions below remain untracked by design. Local .env, generated browser evidence and tooling are ignored. No commit or push was performed.

- Governance and runbooks: AGENTS.md, PROJECT-STATE.md, CURRENT-TASK.md, HANDOFF.md, AGENT-RELAY.md, DECISIONS.md, ROADMAP.md, CHANGELOG.md, SPECIFICATION-INDEX.md, README.md.
- Docker/Git: .gitignore, .dockerignore, .env.example, compose.yaml, docker/php/Dockerfile, docker/php/mdh.conf. Generated .env is local only.
- Working frontend: prototype/index.html, prototype/assets/prototype.css, prototype/assets/prototype.js, prototype/assets/bootstrap-5.3.3.min.css and prototype/assets/BOOTSTRAP-LICENSE.txt. The working copies of prototype/README.md and prototype/CODEX-INTEGRATION.md were carried forward from the archive.
- Verification: tests/baseline_browser.py, tests/browser_qa.py, tests/verify_database.py, tests/verify_runtime.py, tests/verify_sources.py.
- Evidence and handoff: this report, reports/ANTIGRAVITY-NEXT-TASK.md, reports/evidence/ and reports/FILES-ADDED.txt. The manifest enumerates all preserved source/ files.

Agent Relay records task status APPROVAL_PENDING and write owner NONE. The preview remains running on the local machine for owner review.