# Munnar Dreams Holidays — Codex Project Handoff

**Document set:** MDH Booking, CRM & Travel Operations System  
**Specification version:** 1.0  
**Prepared:** 25 November 2026  
**Purpose:** Give Codex a complete, consistent implementation brief for building the MDH web application.

## What this ZIP is

This is a **project handoff and implementation specification**, not a finished, runnable booking application. It contains the product requirements, approved booking form, business rules, architecture, database schema, API contract, UI guidance, operational workflows, security requirements, testing plan, deployment guidance, Codex instructions, examples, and the original Google Apps Script file supplied in this conversation.

Use the package as the source of truth when asking Codex to build the application. Implement in milestones and keep the project runnable at each milestone.

## Start here

1. Read `AGENTS.md`.
2. Read `docs/00_HANDOFF_INDEX.md` and `docs/15_DECISIONS_ASSUMPTIONS_OPEN_ITEMS.md`.
3. Give Codex `artifacts/CODEX_START_HERE_PROMPT.md`.
4. Ask Codex to implement Milestone 0 and Milestone 1 from `docs/14_IMPLEMENTATION_ROADMAP.md` first. Do not ask it to generate the entire system in one unreviewed pass.
5. After each milestone, run the tests and review the acceptance criteria before proceeding.

## Core decisions already approved

- Product: internal web-based booking, CRM, calendar, customer communication and travel operations system for Munnar Dreams Holidays.
- Frontend: HTML5, CSS3 and vanilla JavaScript; Bootstrap 5 may be used for responsive layout.
- Backend: PHP 8.2+ using a maintainable modular MVC/service/repository structure.
- Database: MySQL 8.0+; access only through PHP using PDO prepared statements.
- No React requirement and no direct browser-to-MySQL access.
- Calendar: built-in MDH calendar for now; **do not integrate Google Calendar API in the first release**.
- WhatsApp: Click-to-Chat (`wa.me`) with prefilled, editable templates; a staff member reviews and presses Send. This is not automated delivery.
- Email: prefilled templates and direct SMTP sending from the application; record send success/failure.
- Booking types: Cab Only, Hotel Only, Tour Package, Full Kerala Package, Activity / Experience, Custom Package.
- Booking ID format: `MDH-YYYY-0001`, generated safely under concurrent use.
- Default currency: INR (₹). Default time zone: `Asia/Kolkata`.

## Package map

| Path | Purpose |
|---|---|
| `AGENTS.md` | Persistent instructions for Codex agents working in this repository |
| `docs/` | Product, functional, technical, security, QA and operational specifications |
| `database/migrations/` | Initial MySQL schema migration and reference seed data |
| `artifacts/` | Codex prompt, message templates, feature matrix and sample booking payload |
| `wireframes/` | Text wireframes for dashboard, booking form and calendar |
| `examples/` | Environment and Composer starting files |
| `source/google-apps-script/` | Exact legacy Apps Script source and migration notes |

## Suggested implementation order

Follow `docs/14_IMPLEMENTATION_ROADMAP.md`. At a high level: foundation and authentication → customers/bookings → pricing/payments → calendar/reminders → WhatsApp/email → fleet/hotels/itinerary → documents/reports → hardening and deployment.

## Important safeguards

- Never commit real SMTP credentials, database passwords, session secrets or customer data.
- Do not delete or overwrite the source Google Sheet during migration. Preserve a dated backup and perform a dry run first.
- Do not mark WhatsApp messages as sent just because a WhatsApp link was opened.
- Do not treat an internal reminder as proof that a customer has been notified.
- Do not add Google Calendar integration unless it is separately approved.
- Do not hard-delete bookings or payments; use statuses, reversals and audit history.
