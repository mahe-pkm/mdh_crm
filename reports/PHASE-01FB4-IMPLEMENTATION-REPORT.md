# Phase 01F-B4 implementation report

26 November 2026 · Munnar Dreams Holidays CRM

The operations calendar and follow-up queues passed localhost acceptance. The approved baseline is `bdfaede2b4a72a8ae7fa63973c46d695e85ba84c`. Integration changes are unstaged and uncommitted for owner review. The preview is running at [localhost](http://127.0.0.1:8180/prototype/).

## Implemented and verified

| Area | Result | Observed behaviour |
| --- | --- | --- |
| Calendar views | PASS | Month, week, day and agenda share one projection. Custom agenda ranges reject reversed dates. Event type, staff or consultant, booking category, booking status, resource or reference search and historical visibility can be combined. |
| Source schedules | PASS | Travel periods, hotel arrivals and departures, vehicle and driver assignments, activities, itinerary days and sightseeing use saved category-aware source data. Missing schedules remain unscheduled. Cancelled records remain visible in history. |
| Assignment boundaries | PASS | Multi-day and overnight assignments use the existing transport logic. An assignment ending at exactly midnight ends on the preceding date. Seconds after midnight include the next date. The allocation editor remains the place to review conflict warnings. |
| Queues and dashboard | PASS | Open, overdue, unscheduled and historical tasks are available. Follow-ups and internal reminders support pending, snoozed, completed and cancelled states. Snoozing preserves the original date. The pending confirmation queue is status-based. Dashboard summaries use the same projections. |
| Source links and concurrent tabs | PASS | Opening a booking and returning preserves the originating route, view, range and filters. Saved updates from a second tab refresh operational views. Unsaved editor text remains open until the user discards or saves it. A failed storage write preserves the saved record and the open form for retry. |
| Financial and privacy boundaries | PASS | A dated positive balance creates a local payment-due projection. An undated positive balance appears as unscheduled, and a dated credit appears in history. Local workflow tests preserved booking and customer IDs, totals, paid amounts, charge identity and price, private hotel and transport amounts, saved rate and estimate history, and package snapshots. Customer-facing itinerary and calendar summaries exclude private supplier amounts, driver contact and licence details, internal notes, and estimate reasons. |
| Stable records | PASS | Projections remain tied to booking and allocation IDs without creating duplicate stored events or transactions. Duplicate legacy nested IDs are distinguished during projection without discarding either allocation or rewriting the saved booking. |
| Prior workflows | PASS | Real browser regression covered all six booking categories, the booking and customer register, hotel pricing, transport conflicts, itinerary and branded preview, and earlier finance, validation and responsive checks. |

A date-only task becomes overdue after its date has passed in Asia/Kolkata. A timed task uses its saved local time. Monday is the display start of the week. These are prototype display conventions. Planned sightseeing and provisional allocations remain labelled as such.

## Actual regression results

The six Node suites passed **204 of 204** logic and math checks.

| Suite | Checks passed |
| --- | ---: |
| Operations calendar | 45 |
| Itinerary migration | 38 |
| Transport | 32 |
| Hotel | 32 |
| Booking register and customer CRM | 38 |
| Pricing and booking math | 19 |

The consolidated Playwright run passed **114 of 114** cases on the served site. The new Phase 01F-B4 suite used Edge and included a Chrome mobile check. All 11 suite processes returned exit code 0.

| Browser suite | Cases passed |
| --- | ---: |
| Phase 01F-B4 calendar and follow-ups | 11 |
| Phase 01F-B3 itinerary | 16 |
| Phase 01F-B2 transport | 15 |
| Phase 01F-B1 hotel | 13 |
| Original browser regression | 22 |
| Phase 01D targeted QA | 10 |
| Phase 01E focused, candidate and closure | 8 |
| Phase 01F-A register and closure | 19 |

The calendar and follow-up layouts were captured at 360, 390, 768, 1024, 1366 and 1440 px. The six additional Edge checks passed for keyboard switching between views, labelled native select operation, agenda overflow and small-screen action targets. Visual review identified an imprecise filter control label. The filter selects now use explicit accessible label references. The 11-case Phase 01F-B4 suite was rerun successfully after this correction. The new cases passed the console and failed-request checks. The consolidated run recorded **0 FAIL** and **0 BLOCKED**. Separate-device LAN, tunnel, phone hardware and production workflows were **NOT RUN**. The mocked-DOM candidate utility was retained and was **NOT RUN** for this closure. Actual served-site results provide the browser acceptance.

## Archive and recovery evidence

- Candidate ZIP CRC and all 12 manifest entries passed. Three replacement-file hashes matched both Git and the clean worktree before changes.
- Candidate SHA-256 `b8d54aba9723f3c1d125b137c7f596ea5fccd4c81b99bf2cd599c57bcfffbd34`.
- Pre-change snapshot `reports/evidence/phase-01fb4/before-integration.zip` has SHA-256 `a3ce48fce747044355db6de5f64f42fc8ef1cda5dce85e0e7819682a9c2b7fd9`.
- Original source manifest passed 43 SHA-256 comparisons. All 44 archived source files, including the manifest, matched the original archive byte for byte.
- Browser results and logs are under `reports/evidence/phase-01fb4/final/`. The consolidated result is `browser-results.json`. Calendar and follow-up screenshots for all six widths are under `final/phase01fb4_qa/`. The six keyboard and agenda checks and two agenda screenshots are under `final/visual-review/`. Logic logs and `source-integrity.txt` are in the phase evidence root.

## Changed paths

- Frontend `prototype/index.html`, `prototype/assets/prototype.js`, `prototype/assets/crm-register.js`, `prototype/assets/operations-calendar.js`, `prototype/assets/operations-calendar.css`.
- Tests `tests/phase01fb4_logic.test.cjs`, `tests/phase01fb4_qa.py`, `tests/phase01fb4_dom_smoke.py`.
- Project records `AGENT-RELAY.md`, `CURRENT-TASK.md`, `PROJECT-STATE.md`, `HANDOFF.md`, `DECISIONS.md`, `ROADMAP.md`, `CHANGELOG.md` and both Phase 01F-B4 reports.

## Remaining work

This prototype uses browser-local data and source-derived event identifiers. Shared multi-user scheduling, durable and independently editable calendar events, immutable audit history, staff authorization, background delivery and API persistence are outside this phase. Policy decisions remain open for staff assignment and escalation, reminder timing, and commercial rules. The pending queues contain synthetic records. Localhost has been verified and separate-device LAN remains deferred.

The next checkpoint is owner approval for independent Antigravity QA using a Gemini Pro-class model with Medium reasoning. Agent Relay ownership is NONE.
