# Phase 01G specification coverage

This is the starting inventory for independent verification. The authoritative files are indexed in SPECIFICATION-INDEX.md under source/mdh-codex-handoff/. Local coverage labels describe implementation scope.

| Authority | Local coverage | Owner decisions and future backend |
| --- | --- | --- |
| 01 product, 02 booking, 03 workflows | Implemented locally: six categories, drafts and validation, status, identity, register, charges, service allocation | Durable customer/booking IDs, transactions, concurrent writes, approval and role scope |
| 03 workflows, 05 database, 07 UI | Implemented locally: hotel rates/snapshots, vehicle/driver masters, assignment conflicts, packages, activities, itinerary | Confirmed supplier operations, override authority and authenticated catalogue persistence |
| 08 calendar and reminders | Partial: booking projections, assignment and trip views, follow-up states and due dates | Staff routing, schedule worker, notification channels, escalation, persistently audited calendar |
| 03 finance, 05 schema, 06 API, 13 legacy | Partial: exact paise, undated opening, dated receipts, costs, liabilities, settlements, balances and CSV | Legacy reconciliation, refunds, reversals, GST, discounts, expense approvals, accounting recognition and durable ledger |
| 01 product, 06 API, 16 branding | Partial: five demo previews, saved historical terms, local A4 | Official names/branding/contacts, numbering, document versions, retention, secure PDF issue/retrieval. Voucher and statement scope requires approval |
| 09 communications and starter template artifact | Partial: exact starter templates and editable local drafts | Consent, send permissions, approved wording, WhatsApp/SMTP delivery, outcome logs and durable templates |
| 01 roles, 05 schema/seed, 06 API, 10 privacy | Partial: role reference and session settings | Organization masters, staff lifecycle, server authentication, enforced permissions, audit and retention |
| 04 architecture, 05 database, 06 API, 10 security | Readiness review only: compare schema/API and current domain projections | PHP service boundaries, MySQL constraints and transactions, API gaps, permissions, audit, idempotency and migrations |
| 07 UI, 11 acceptance, 16 brand | Local implementation and earlier tests exist | Review actual visual consistency, copy, document pages, browser storage behavior and accessibility |
| 12 operations, 14 roadmap, 15 decisions, 17 release | Deferred: readiness inspection of existing materials | Production, backup/security verification, release controls and owner decisions |

Record confirmed frontend regressions separately from requested enhancements, owner decisions and intentionally deferred authenticated functionality.
