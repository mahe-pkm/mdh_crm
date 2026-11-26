# Phase 01F-B1 closure report

**MDH_PHASE01FB1_BASELINE_READY_WITH_WARNINGS**

26 November 2026, Asia/Kolkata

The owner accepted independent Antigravity QA (`MDH_PHASE01FB1_QA_APPROVED`, zero P0–P2 findings). Phase 01F-B1 closes at a local Git baseline. The warning is limited to separate-device LAN access, which was not exercised.

| Observation | Decision and verification |
|---|---|
| MDH-QA-01FB1-01 | Resolved with accessible Settings help. The existing reset restores the booking sample and preserves the hotel catalogue. In Edge and Chrome, cancel preserved the added booking, confirming restored the three sample rows, and reload preserved the catalogue bytes while retaining the custom synthetic property. |
| MDH-QA-01FB1-02 | Intentional workflow retained. Stage new version and archive keep prior records available. No in-place editing or rate history changes. The browser test verified staged rejection for expired and overlapping rows, activated an explicit replacement, and verified predecessor/successor history after reload. |

## Actual checks

- **PASS** 4/4 focused browser cases, including the reset in Edge and Chrome, staged and archived rate history, and the booking editor's historical snapshots and privacy.
- **PASS** Historical snapshot verification retained the ₹10,904.00 four-night copy after catalogue changes. The browser saved a reasoned override and preserved the previous rate history. Customer selling price ₹15,000.01, paid ₹1,000.02 and due ₹13,999.99 remained correct. Private supplier cost, version data, notes and reasons stayed out of booking review, detail and standard CSV.
- **PASS** Changed JavaScript syntax and 89 logic/math checks (32 hotel, 19 pricing, 38 CRM). The original archive passed 43 hashes and all 44 member byte comparisons.
- **PASS** Localhost and direct LAN responded HTTP 200 from the workstation. **NOT RUN** separate physical LAN device, full 72-case repeat, Docker/database revalidation. The prior 72-case integration run and accepted independent QA remain the baseline evidence.
- **No closure blockers.** Evidence and a recoverable pre-change snapshot are in `reports/evidence/phase-01fb1-closure/`. Snapshot SHA-256 is `187e5124929e03eb228ccf6812e5caa9e66c7de477c49921527cc766a119a748`.

## Git checkpoint and handoff

The parent is `d6a49a3eda6c91d32d970eaa0fe4b8ab1cfc7caa`. The local baseline is the commit carrying this report. The delivered report and package verification carry its exact SHA. Settings help is the only closure change to the independently reviewed prototype. The checkpoint also includes the previously verified hotel implementation, tests, independent QA and updated project memory. The reviewed local ZIP exports exact committed file bytes, with a separate manifest, handoff documents and selected synthetic evidence. Credentials, real customer, driver and supplier data, workbooks, actual environment files and runtime outputs are excluded by the reviewed paths.

## Transport integration and remaining decisions

Reuse the existing editor's repeatable cab rows, demo fleet and driver fields, customer pricing and legacy row IDs. Use the calendar's departure projection and redacted booking register/detail as integration points. The hotel catalogue is a reference for stable IDs, archive history and explicit private cost snapshots. The original schema and written contract define vehicle and driver masters and assignments, but fleet scheduling, real availability, editable masters, private transport estimates and authenticated conflict overrides remain future work.

Owner decisions remain on tariffs, included kilometres, driver allowances and permits, conflict boundaries, capacity and ownership rules, driver/supplier access, tax, discounts, cancellation/refunds and approval roles. The source handoff defines the proposed scope. Phase 01F-B2 awaits owner authorization. Agent Relay ownership is NONE.
