# Phase 01F-B4 closure report

**MDH_PHASE01FB4_BASELINE_READY_WITH_WARNINGS**

26 November 2026, Asia/Kolkata

The owner accepted independent QA status `MDH_PHASE01FB4_QA_APPROVED` and authorized the local checkpoint and Finance and Reporting source handoff. Localhost remains available at [the MDH prototype](http://127.0.0.1:8180/prototype/). Separate-device LAN remains deferred.

| Finding | Result | Verified correction |
| --- | --- | --- |
| MDH-QA-01FB4-01 | PASS | Follow-ups has a labelled Staff / consultant dropdown with All, Unassigned and names already recorded on applicable tasks or bookings. The operational queue, pending confirmations and booking follow-up register apply the shared booking search, category and status scope. Queue counts use that scope while retaining Open, Overdue, Unscheduled, History and All. A consultant can find tasks on their bookings even when the task assignment is to another named person. Unassigned means neither task assignee nor booking consultant. Pending confirmations use the booking consultant. Opening a booking and returning preserves the filter values and queue status. |
| MDH-QA-01FB4-02 | PASS | Month and Week day targets are at least 44 × 44 CSS px at 360, 390, 768 and 1440 px without overlapping hit areas or page overflow. Narrow layouts use compact counts and offer a 44px-tall button to open the current period in Agenda. The selected date stays in context. Keyboard focus remains visible. If a viewport below 360 px, browser zoom or another width constraint leaves less than 314 px for seven cells plus gaps, grid cells may be narrower than 44px. The full-width-compatible agenda shortcut provides an alternative. |

## Actual verification

| Checks | Result |
| --- | --- |
| `tests/phase01fb4_closure_qa.py` | PASS 8/8 in Edge and 8/8 in Chrome at 360, 390, 768 and 1440 px. Mobile taps were exercised with touch enabled. |
| `tests/phase01fb4_qa.py` | PASS 11/11 on the served site. Calendar projections, cross-tab refresh, due/credit handling, follow-up lifecycle, storage retry, pricing and snapshot invariance, and customer-facing privacy. |
| `tests/phase01fa_qa.py` | PASS 15/15 on the served site. Booking and CRM filters, return context, summaries, exact CSV and privacy. |
| Operations, pricing/math and CRM Node suites | PASS 45 + 19 + 38 = 102 checks. |
| Original archive | PASS 43 SHA-256 entries and all 44 original files, including the original manifest, compared byte for byte. |
| Full 114-case historical rerun, physical phone hardware, separate-device LAN, Docker/database validation | NOT RUN. Focused regressions cover the closure changes. |

The initial targeted run reported four follow-up fixture failures because it stored Completed in the advanced scalar map while the saved lifecycle field is on the booking record. The fixture was corrected and pinned to a fixed business date. The final runs have zero failed or blocked cases. The fixture and browser context use synthetic data. Evidence and the recovery snapshot are in `reports/evidence/phase-01fb4-closure/`.

## Baseline and finance source handoff

The checkpoint containing this report descends from `bdfaede2b4a72a8ae7fa63973c46d695e85ba84c`. Its exact SHA, ZIP file count, size and byte-comparison result are recorded in the package verification accompanying `MDH-GPT-Phase01FC-Source-Handoff.zip`.

The handoff includes complete working frontend, original finance and reporting specifications, schema and API references, current automated tests and project records. Integration points include charge-line pricing, legacy recorded paid, balance/credit helpers, Accounts, dashboard and CRM summaries, due dates, CSV exports, private hotel rate snapshots, and transport estimate history. The finance documents map existing support and gaps, including the absence of a local dated payment ledger, structured activity cost estimates, actual expenses and supplier settlements.

Outstanding owner decisions include legacy advance provenance and reconciliation, refunds and cancellation handling, discounts, GST, receipt and approval roles, expense actualization, supplier settlements, accounting recognition and report inclusion rules. Phase 01F-C implementation awaits approval. Agent Relay ownership is NONE.
