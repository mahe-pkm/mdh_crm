# Phase 01F-B3 closure report

**MDH_PHASE01FB3_BASELINE_READY_WITH_WARNINGS**

26 November 2026, Asia/Kolkata

The owner accepted `MDH_PHASE01FB3_QA_APPROVED_WITH_WARNINGS`. The closure uses localhost application verification. Separate-device LAN access remains deferred as an environmental issue.

| Finding | Verified correction |
|---|---|
| MDH-QA-01FB3-01 | The branded itinerary shows saved booking-specific cab terms and the applied historical package snapshot when its itinerary is present and active. Duplicate lines within each list are removed, preserving booking-specific text first. Cancelled legs, hidden services, cancelled/lost booking terms, inactive package context, private fields and older or mutable catalogue text are excluded. Empty sections are omitted. |
| MDH-QA-01FB3-02 | Escape closes the preview while focus is inside it and returns focus to the originating control. The Close button uses the same path. The mobile navigation menu keeps its own Escape handling. Neither action changes the booking. |

## Actual verification

- PASS 16/16 focused browser cases in Edge and Chrome. Both preview entry points, snapshot version retention, booking customization, past/cancelled/empty data, HTML escaping, privacy, keyboard focus and all four branded images passed.
- PASS Saved selling amount ₹15,000.01, recorded paid ₹1,000.02 and due ₹13,999.99. Existing linked charges, private supplier history and customer identity passed focused regressions.
- PASS Seven JS syntax checks and 159 logic/math checks. CRM archive verified 43 SHA-256 entries and all 44 original files byte for byte. The pinned itinerary ZIP hash and four branding files match earlier verification. Migrated sightseeing data remains byte-identical. The original itinerary repository was left untouched.
- NOT RUN full 101-case repeat, separate-device LAN retest, Docker or database validation. Localhost remained available. Network configuration was outside the closure scope.
- Evidence and the recovery snapshot are under `reports/evidence/phase-01fb3-closure/`.

## Local checkpoint and operations handoff

The parent commit is `dcf6f2b3664b831a129fd879ef1c57f8fd1cabf5`. The commit carrying this report is the local baseline. The delivered report and package verification contain the exact SHA, size, file count and manifest result.

The package includes complete frontend assets, tests, project memory and relevant original specifications and schema/API contracts. Phase 01F-B4 can reuse the departures calendar, date/status helpers, booking register, CRM, hotel dates, transport assignment/conflict data, activity and itinerary schedules, follow-up fields and paise summaries. The handoff distinguishes proposed projections from original requirements and preserves existing source records. Owner decisions remain on due-date capture, overdue/escalation timing, staff routing and permissions, cancellation treatment and reminder delivery. Phase 01F-B4 awaits owner authorization. Agent Relay ownership is NONE.
