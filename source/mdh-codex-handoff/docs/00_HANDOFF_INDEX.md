# Handoff index

## Objective

Give Codex enough context to build the remaining Munnar Dreams Holidays system without re-eliciting decisions already made in the project discussion.

## Reading order

| Order | Document | What it settles |
|---:|---|---|
| 1 | `01_PRODUCT_REQUIREMENTS.md` | Product purpose, users, scope and modules |
| 2 | `02_BOOKING_FORM_SPEC.md` | Approved form fields and the six dynamic booking types |
| 3 | `03_WORKFLOWS_AND_BUSINESS_RULES.md` | Booking lifecycle, pricing, payments, customer and fleet rules |
| 4 | `04_SYSTEM_ARCHITECTURE.md` | Technology and code structure |
| 5 | `05_DATABASE_DESIGN.md` + SQL migration | Data model and relationships |
| 6 | `06_API_CONTRACT.md` + OpenAPI file | Backend interface |
| 7 | `07_UI_UX_SPEC.md` + wireframes | Screens and interaction conventions |
| 8 | `08_CALENDAR_AND_REMINDERS.md` | Internal calendar and reminder engine |
| 9 | `09_WHATSAPP_EMAIL_COMMUNICATIONS.md` | Message templates, Click-to-Chat and SMTP |
| 10 | `10_SECURITY_AND_PRIVACY.md` | Security and customer data handling |
| 11 | `11_TEST_PLAN_AND_ACCEPTANCE.md` | How to prove the system works |
| 12 | `12_DEPLOYMENT_BACKUP_AND_OPERATIONS.md` | Hosting, cron, backup and recovery |
| 13 | `13_LEGACY_SHEET_MIGRATION.md` | Existing Sheet structure and migration mapping |
| 14 | `14_IMPLEMENTATION_ROADMAP.md` | Codex development sequence |
| 15 | `15_DECISIONS_ASSUMPTIONS_OPEN_ITEMS.md` | Approved decisions and explicit unresolved choices |

## Current state

The existing Google Apps Script was found in this conversation and copied unchanged to `source/google-apps-script/MDH_Booking_Database.gs`. It is a 396-line script for Customer Entry, Booking Register, Dashboard and Settings sheets. The script is a source reference, not code to deploy into the PHP application.

The user approved the New Booking Form blueprint and the six booking types. They also approved a built-in calendar in place of Google Calendar API for now, plus WhatsApp prefilled messages and prefilled/direct email messaging.

## Deliverable interpretation

This ZIP is a **Codex build handoff pack**, not a completed production application. Codex should use it to create the application source code in a separate project workspace. The handoff deliberately does not contain credentials, a real admin password, live customer data or a production `.env`.
