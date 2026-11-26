# Phase 01F-D implementation report

27 November 2026 · Munnar Dreams Holidays CRM

**MDH_PHASE01FD_LOCAL_READY**

The candidate was integrated locally from baseline `382dcf65a9ceb38964491958a5fc14d135dd2d65`. ZIP CRC, all 13 manifest entries and both replacement-file hashes passed. The recoverable snapshot is `reports/evidence/phase-01fd/before-integration.zip`. The original archive passed its CRC, 43 hashes and all 44 byte comparisons.

| Area | Accepted behavior |
| --- | --- |
| Document Centre | Five unissued previews from saved records. Quotation, booking confirmation, branded itinerary, individual dated receipt and internal driver sheet. Confirmation and driver previews enforce the local status prerequisites. Draft, cancelled and lost gate general previews. A dated receipt remains available on a historical booking. Opening paid is excluded from receipts. |
| Source and privacy | Escaped customer fields and stored historical package terms. Customer outputs exclude supplier prices, margin, driver private data, internal IDs, receipt references and private notes. The driver sheet is labelled internal and requires a saved confirmed leg in an active cab service. Documents leave booking and ledger records untouched. |
| Print | Printed a synthetic single-page receipt and a four-page 12-day itinerary to local A4 PDFs using Chromium's print engine. Reviewed rasterized pages, intact day blocks, logo and amounts, privacy, no navigation or form controls, and a demo header on every printed page. All four original branding assets matched served bytes. |
| Communication | Exact eight source templates. Explicit session template updates and activation, editable local drafts, receipt and status gates, placeholder warnings and recipient format checks. Driver contact sharing remains deferred. Cross-tab edits invalidate the output even after switching template selection. Reload fetches saved booking data. |
| Administration | Session-only organization draft values, existing synthetic staff references, six seed roles, 33 permissions and the exact SQL grant matrix. The matrix is reference only. Existing sample reset preserved catalogue data in regression. |
| Accessibility | Labelled selects, Escape and restored focus, keyboard matrix scrolling, small-screen targets and page-overflow tests at 360, 390, 768, 1024, 1366 and 1440 px. |

## Actual results

- PASS 47 document logic checks and 260 existing logic and math checks.
- PASS 12 supplied served-site checks and 10 focused served-site cases. PASS 79 historical browser cases across all six booking categories, CRM, operations, finance/reset and itinerary.
- Initial failures were retained in evidence. The SQL comparison initially omitted role descriptions from its parser. A historical case expected the old Message Templates placeholder. A draft interaction exposed an overly broad change handler during a scrolled capture. The tests and affected interaction were corrected and the relevant suites rerun.
- PASS local A4 render, four served branding assets and archive integrity. No final FAIL or BLOCKED cases.
- NOT RUN LAN, physical printers/devices, production delivery or backend integration. The candidate's mocked-storage exercise was unnecessary for served-site acceptance.

Evidence is under `reports/evidence/phase-01fd/`. Use `browser-results.json`, `accepted.log`, `accepted/`, `regression/`, `base-retest/` and `source-integrity.txt`.

## Remaining decisions

Document numbering and historical issue versions, voucher and statement scope, tax, bank instructions, terms, approval roles, consent, delivery settings, template persistence and audit retention remain open. PHP/MySQL integration will be required for official document issue, secure storage, enforceable access, provider operations and durable logs. The current print output is a local demo. LAN remains deferred. Changes are unstaged and uncommitted. Agent Relay ownership is NONE. Stop at owner approval for independent QA. Phase 01G requires separate authorization.
