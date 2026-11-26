# Phase 01F-A closure report

**MDH_PHASE01FA_BASELINE_READY_WITH_WARNINGS**

26 November 2026, Asia/Kolkata

Both independent QA findings passed on the corrected local prototype. The warning is limited to LAN access from a separate device, which was not exercised in this closure. The host reached both preview URLs.

| Finding | Final result | Verification |
|---|---|---|
| MDH-QA-01FA-01 | RESOLVED | A shared visibility predicate omits cancelled hotel, vehicle and activity allocations from active Booking Detail and Local booking review. It also excludes cancelled allocation dates from the booking date projection used by the register and departures calendar. Category toggles and redaction remain in effect. |
| MDH-QA-01FA-02 | RESOLVED | Customer booking history renders `2026-11-28 to 2026-12-04` through the shared range formatter. Register and directory ranges use that formatter. Booking Detail still uses independent start/end fields. |

Cancelled rows retain IDs, status, supplier cost and private history when saved and reloaded. A synthetic linked historical fee, ₹100.01 booking total, ₹110.25 recorded paid and ₹10.24 recorded credit all survived a round trip. Charge eligibility, payment recording and cost values use their existing rules. Vehicle and activity cancellation status was tested on stored rows. Those editor sections have no cancellation status control. The local itinerary shows public day and stop content, with no structured hotel or vehicle IDs for pruning free text. Dedicated hotel check-in/out events, receipts, refunds, expense history and approvals remain future features.

## Verification

| Run | Actual outcome |
|---|---|
| Reproduction before corrections | FAIL as expected, 4/4 cases, both findings reproduced in Edge and Chrome. |
| Focused closure cases, Edge at 1440 px and Chrome at 360 px | PASS, 4/4. Mixed allocations, booking review and detail, private fields, unchanged historical fee and credit, stable IDs on save/reload, legacy accommodation, history formatting and calendar. |
| Booking Register / Customer CRM | PASS, 15/15. |
| General prototype regression | PASS, 22/22, across six categories and 360–1440 px. |
| Phase 01D browser regression | PASS, 10/10, including Chrome parity. |
| Phase 01E editor, candidate and closure | PASS, 8/8, covering repeatable services, pricing, privacy, legacy migration and linked charges. |
| JavaScript and assertions | PASS, 3 scripts and 57 logic/math assertions. |
| Original archive | PASS, 43 SHA-256 entries and all 44 original ZIP members byte for byte. |
| Local and direct LAN preview from the host | PASS, HTTP 200 and Edge mobile-width navigation through register, detail and customer profile at both addresses. |
| Separate physical LAN device, Docker/database revalidation | NOT RUN. |

Browser total after fixes is 59/59. Regression used synthetic data and isolated Edge 158.0.4370.33 and Chrome 158.0.8127.37 contexts. Evidence is under `reports/evidence/phase-01fa-closure/`, including before/after results, desktop/mobile screenshots, suite logs and preview results. The recoverable pre-change snapshot is `before-closure.zip` in that directory (18 files, SHA-256 `6c527c34ac680bdfcf431d122e3218b5f119ae5385a5da400536cbfb71e03a0b`).

## Local baseline and handoff

Parent baseline is `af39d6bab8f3d96cbc23435ba747772094744a81`. The closure baseline is the local commit carrying this report. Its SHA and final export verification are recorded in the delivered closure report and `reports/evidence/phase-01fa-closure/package-verification.json`. The exact staged paths are allowlisted and reviewed for credentials, confidential exports and private data. The handoff uses committed repository bytes, four handoff documents, the manifest and selected synthetic QA evidence. Agent Relay ownership is recorded in the repository's `AGENT-RELAY.md`; MDH-CRM is absent from the desktop AgentRelay registry. The closure ends at the owner checkpoint.

## Hotel module integration

The next candidate can reuse `prototype/assets/advanced-editor.js` for repeatable allocations, legacy normalization and nights, `prototype/assets/prototype.js` for dates/calendars, and `prototype/assets/crm-register.js` for saved summaries and privacy projections. The original SQL supports hotels, room types, optional catalogue FKs, property snapshots, room counts, meal text and private supplier cost. Seasonal B2B and rack rates, occupancy and supplement rules, versioned snapshots, staged import, manual overrides and related contracts are future extensions. The handoff documents those gaps and requires synthetic preview data. The two confidential rate workbooks are managed separately.

GST, discount authority, cancellation fees, refunds, supplier cost visibility, override approvals, and confidential import/activation permissions remain open. The local previews remain at http://127.0.0.1:8180/prototype/ and http://192.168.1.10:8180/prototype/. Phase 01F-B1 implementation awaits owner approval.
