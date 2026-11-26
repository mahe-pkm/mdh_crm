# Phase 01F-B2 closure report

**MDH_PHASE01FB2_BASELINE_READY_WITH_WARNINGS**

26 November 2026, Asia/Kolkata

The owner accepted independent Antigravity QA (`MDH_PHASE01FB2_QA_APPROVED`, no P0–P2 findings). The warning concerns unverified access from a separate LAN device.

| Finding | Verified correction |
|---|---|
| MDH-QA-01FB2-01 | Drivers filters by All, Active, Inactive or Archived. Vehicles still includes Maintenance. Archived filter was exercised. |
| MDH-QA-01FB2-02 | Driver cards show valid through, expired, or expiry unknown. The established Asia/Kolkata business date is used. The expiry date remains valid through that date. |
| MDH-QA-01FB2-03 | The internal booking allocation editor shows prior private estimates after reload, newest first, with amount, reason and timestamp when recorded. Zero amounts remain visible. The disclosure works by keyboard. Reasons render as text. |

## Actual verification

- PASS 15/15 focused transport browser cases in Edge and Chrome, including the two new cases covering all three findings. Coverage also includes assignment conflict rules, storage retry, archived history, and widths at 360, 390, 768, 1024, 1366 and 1440 px. The previously recorded 85-case integration run was preserved.
- PASS Financial isolation and privacy. The test kept ₹15,000.01 selling and ₹1,000.02 paid while recording private estimates. Internal history was present after reload. Prior amounts/reasons and driver contact were absent from customer review, saved detail and standard CSV.
- PASS Five JavaScript syntax checks and 121 logic/math checks. Original archived source passed 43 SHA-256 hashes and all 44 file byte comparisons.
- PASS Desktop host verified localhost and direct LAN in Edge at 390 px, including Drivers and current transport asset bytes. NOT RUN separate physical LAN device, repeat of the full integration suite, Docker or database validation.
- Closure evidence and recovery snapshot are in `reports/evidence/phase-01fb2-closure/`. Snapshot SHA-256 `ee3bac356ec0ae856b8fdfcfb68ce7f6721f8a3238e1f748e6e62e02b551bc27`.

## Baseline and itinerary handoff

Parent baseline `ce18c1f41b1f4d4b67b09ac872fadd3c2d80b4c5`. The commit carrying this report is the new local baseline. Its exact SHA and ZIP verification are recorded in the delivered report and package-verification.json. The package contains the complete CRM frontend and original specifications for itinerary, package/activity, booking, pricing and privacy. Standalone package/activity catalogue views are still placeholders. The existing structured itinerary editor, booking activities and hotel/transport pricing and snapshots are present.

The owner approved selective migration from [MDH_Itinerary](https://github.com/mahe-pkm/MDH_Itinerary) at `d0b5aa02bab8cb724009b66a48ee5e1fe81976e6`. The 71 sightseeing records are identified by the owner's prior review. The separate input was not cloned, modified or imported in closure. Review the migration brief for destination and direction, CRM itinerary integration, branded customer output, and reusable packages and activities. Banking, tax rates, cancellation text and unverified claims remain excluded. CRM stays authoritative for customers, bookings and finance. Phase 01F-B3 awaits owner authorization.

Both local previews remain running. Agent Relay ownership is NONE.
