# Phase 01F-B2 implementation report

**MDH_PHASE01FB2_LOCAL_READY**

26 November 2026, Asia/Kolkata

The vehicle and driver masters, booking transport allocations and private cost decisions are integrated into the synthetic local prototype from the approved v0.5 candidate. The baseline remains `ce18c1f41b1f4d4b67b09ac872fadd3c2d80b4c5`. Owner approval is pending for independent QA.

## Implemented and verified

- The Vehicles and Drivers screens provide synthetic list, search and status filtering, management forms, and stable IDs. Archiving preserves references. Restoring returns records to inactive until a deliberate reactivation. Vehicle registration uniqueness includes archived records. Reference passenger capacity, AC, ownership, supplier reference, driver contact/licence and preferred vehicle remain local.
- Cab allocations retain the manual fallback and saved legacy selections. Assigning a catalogue vehicle or driver copies historical metadata. Reassignment retains the preceding snapshot, even after a resource is renamed or archived. Cancelled legs retain their ID and history and are excluded from active projections and conflict checks.
- The demo checks both resources for overlaps in the same booking and across active saved bookings. Checks are refreshed from current local records and repeated with the latest booking data inside the existing persistence path before a non-draft write. The new second-tab case proves a newly saved driver conflict is detected and a reasoned decision is required before the booking can be saved. Unresolved, adjacent, cancelled and inactive cases are covered. Drafts remain available. Half-open windows and no turnaround buffer are prototype assumptions pending approval.
- Private transport estimates use integer paise. The editor records a manual amount, reason and assignment projection. Editing relevant inputs makes the estimate stale. Previous decisions remain in history. A synthetic ₹1,234.56 estimate left ₹15,000.01 of customer charges and ₹1,000.02 recorded paid unchanged. Customer review and standard CSV omit private costs, reasons and driver contact. Allowance, permit, toll and kilometre inputs are references. No tariff or expense ledger is generated.
- The separate transport key is `mdh-demo-transport-v1`. Reading the seed fixtures performs no storage writes. Malformed storage is preserved and disables master changes. A forced catalogue quota failure left the form open and a retry succeeded. Booking reset retains the transport and hotel catalogues.

## Actual verification

| Check | Outcome |
|---|---|
| Candidate ZIP, approved baseline and snapshot | PASS. Archive CRC and all 11 manifest hashes matched. All 3 replacement hashes matched the committed baseline and working files. Recovery snapshot verified byte for byte. |
| Candidate browser run before integration refinements | PASS 10/10. |
| Final transport browser acceptance | PASS 13/13. Includes supplied cases and three additional checks for second-tab conflicts, historical reassignment/CSV privacy, write failure and reset isolation. |
| Existing browser regressions | PASS 72/72. General 22, Phase 01D 10, Phase 01E 8, Phase 01F-A 19 and hotel 13. Covers all six booking types, legacy records and hotel rate history. |
| JavaScript and logic/math | PASS. Five JS syntax checks, 32 transport scenarios and 89 existing hotel, pricing and CRM checks. |
| Responsive and keyboard | PASS. Edge at 360, 390, 768, 1024, 1366 and 1440 px. Chrome mobile parity. Two supplemental checks verified keyboard traversal, visible focus, one dropdown caret and sampled 44 px mobile controls while viewing an actual conflict. Inspected desktop and mobile screenshots. |
| Original archive | PASS. 43 SHA-256 entries and all 44 original ZIP file comparisons. |
| Localhost and direct LAN | PASS from the host workstation in Edge at 390 px. Five updated files matched served bytes at both origins. Vehicles, Drivers and Hotels rendered. |
| Separate physical LAN device, infrastructure revalidation and independent Antigravity QA | NOT RUN. |
| Final local blockers | None. |

Final consolidated browser run is 85/85. Evidence is under `reports/evidence/phase-01fb2/`. See `final/browser-summary.json`, the per-suite JSON, browser logs and `preview-smoke.txt`. Representative screenshots are the catalogue at desktop and mobile widths and the assignment warning in `visual/`. The recoverable snapshot is `before-integration.zip`, SHA-256 `549e2c03719a50fe94f5e549b2ef2848079da14978610f9235e6210f978e5df6`. The original candidate and archived source were preserved.

## Remaining decisions and feature gaps

Catalogue cards show saved assignments. A dedicated transport availability calendar, live fleet data, cross-user locking, authenticated conflict overrides, personnel and supplier privacy enforcement, and approved customer contact sharing require later work. The current reason workflow records local decisions and confers no approval authority. Browser-local checks cannot guarantee operational availability or cross-user concurrency. Real tariff structures, kilometre allowances, driver allowances, permits, tax, refunds, cancellation, turnaround times and approval policies remain open.

## Modified files and handoff

- Replacements are `prototype/index.html`, `prototype/assets/prototype.js` and `prototype/assets/advanced-editor.js`.
- New files are `prototype/assets/transport-catalog.js`, `prototype/assets/transport-catalog.css`, `tests/phase01fb2_logic.test.cjs` and `tests/phase01fb2_qa.py`. The general browser test in `tests/browser_qa.py` now verifies Vehicles as a catalogue and uses Packages for placeholder coverage.
- Project memory and both Phase 01F-B2 reports are updated. Hotel module assets, CRM assets, imported source, Docker and database files are preserved.
- All work is unstaged and uncommitted on local `main`. Agent Relay write ownership is `NONE`. Both previews remain running at http://127.0.0.1:8180/prototype/ and http://192.168.1.10:8180/prototype/. Stop at owner approval for independent QA.
