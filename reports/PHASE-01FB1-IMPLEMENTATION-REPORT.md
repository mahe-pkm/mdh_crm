# Phase 01F-B1 implementation report

**MDH_PHASE01FB1_LOCAL_READY**

26 November 2026, Asia/Kolkata

The local synthetic Hotel Master and B2B Rate Management prototype is integrated with the repeatable booking editor. Owner approval is pending for the independent QA handoff. Local previews remain running at http://127.0.0.1:8180/prototype/ and http://192.168.1.10:8180/prototype/.

## Implementation and hotel data model

| Record | Behaviour |
|---|---|
| Property | Stable ID, name, destination, category and optional fictional contact/notes. Search by name, destination or category. Filter by destination. Edit, archive and restore while retaining links. |
| Room category | Stable ID linked to a property, name, maximum guests, optional reference inventory, and archive/restore. Inventory is informational. |
| Rate version | Stable version ID linked to property and room, CP/MAP/AP/EP, base occupancy, inclusive effective dates, B2B price, optional rack and extra-guest prices, tax metadata and one optional explicit supplement interval per version. Stage and activate independently. Archive versions, or explicitly activate a linked replacement and archive its predecessor together in one storage write. Other overlaps still block activation. |
| Booking allocation | Existing v2 row ID plus optional catalogue property/room IDs, copied display values, estimate inputs, per-night version snapshots, effective supplier cost, and private manual-decision history. Scalar/v1/manual rows and cancelled allocation history remain compatible with the existing collection adapter. |

The catalogue has its own versioned browser storage key, `mdh-demo-hotels-v1`. Repairs and fixture fallback leave malformed stored data intact. The write-failure browser case preserved the unsaved catalogue form and succeeded after storage was restored. Booking sample reset is independent of the catalogue. Booking and customer ID generation, linking and pricing continue to use the existing local model.

## Rate calculation and booking verification

- Check-in is inclusive and check-out exclusive. Each night must match exactly one active, unexpired version for the selected property, room, meal and occupancy. Gaps, ambiguities, invalid dates, capacity overflow and missing extra-guest prices stop the estimate. Room and per-person supplement quantities are explicit.
- Calculations use integer paise. Checkout-exclusive cross-season sample: four nights total **₹10,904.00**. A two-room supplement case with one explicit extra adult totalled **₹16,056.00**. Rack amounts are recorded metadata. Configured tax-inclusive demo rates can be applied. Excluded or unknown tax bases use manual estimation. No GST is calculated. Rate expiry uses the existing Asia/Kolkata business date. Browser pricing cases use a fixed test date.
- Calculate shows the nightly base, extras, supplement, rate version and total. Apply rechecks the current catalogue and requires the same reviewed quote. Replacing or archiving a catalogue rate leaves existing saved booking copies intact. Editing dates or amount makes an applied estimate stale at confirmation. Recalculate or record a reasoned manual decision. Private history preserves the previous snapshot, amounts, reason and time. The prototype provides a standalone reasoned manual estimate and a manual transition from an applied rate.
- The booking case retained **₹15,000.01** customer selling price, **₹1,000.02** recorded paid and **₹13,999.99** due, along with the booking reference and both allocation IDs. Customer review, saved detail and CSV were checked for private cost, version data, notes and reasons. The existing regression covers explicit customer links, legacy identity isolation, payment/credit calculation and cancelled allocation history. No ledger transactions are created.

## Verification

| Suite | Outcome |
|---|---|
| Candidate package | PASS. CRC and 10 manifest entries verified. The 3 replacement hashes matched the clean approved baseline and working files. |
| Initial candidate browser | 8 PASS, 1 FAIL. Replacing the picker removed the booking review button because it was mounted before the first nested toolbar. The fix mounts review before the main booking action bar. The final test exercises picker changes, multiple allocations and review. |
| Hotel browser acceptance | PASS 13/13. Includes search, property/room CRUD and archive/restore, activation and replacement, historic/overlap rejection, exact estimate/apply, stale state, manual override/unlink, storage errors and privacy. |
| General, Phase 01D, Phase 01E and Phase 01F-A regression | PASS 59/59. General 22, Phase 01D 10, Phase 01E 8, Phase 01F-A 19. Includes all six booking categories. |
| JavaScript and logic/math | PASS. Four JS files checked. 32 hotel scenarios, 19 Phase 01E math assertions, 38 CRM assertions. |
| Responsive and accessibility | PASS at 360, 390, 768, 1024, 1366 and 1440 px in Edge. Chrome repeated hotel keyboard and layout at 390 px. Checked visible focus, single select caret, 44 px sampled mobile controls, no horizontal overflow or failing page/network requests. Inspected desktop and mobile screenshots. |
| Original archive | PASS. All 43 SHA-256 entries verified and all 44 ZIP members match byte for byte. |
| Local and direct LAN preview | PASS from this workstation using Edge at 390 px. Both origins served five updated files byte for byte and loaded Hotels and Bookings. All observed requests stayed on the preview origin. |
| Separate LAN device, fresh Docker/database QA, and independent Antigravity QA | NOT RUN. |
| Final blockers | None for the synthetic local acceptance scope. |

Final browsers: Edge 158.0.4370.33 and Chrome 158.0.8127.37. Final test total is 72/72 browser cases plus 89 logic/math checks. Full logs, screenshots and JSON results are under `reports/evidence/phase-01fb1/`. Representative screenshots are `final/phase01fb1_qa/hotels-1440.png`, `hotels-360.png`, `picker-390.png`, and `booking-estimate-desktop.png` in the same run folder. Candidate diff and integrity evidence live in that evidence directory. Recoverable snapshot: `before-integration.zip` (SHA-256 `8e7fd67003ce979acbf804c2d809cc400d3087eec029cc8c4d22a3f2796a2d27`).

## Confidential import architecture proposal

Real supplier pricing and customer data remain outside the demo. A future authenticated PHP application should accept approved workbook uploads into access-restricted storage outside the web root. Record uploader, batch digest, sheet and row provenance. Parse workbook values as data without running macros or formulas. Run bounded format, type, date, duplicate, overlap, occupancy and monetary validation. Keep original labels for authorized remediation. Stage historical, incomplete and ambiguous rows for review without making them eligible for live pricing.

Authorize import, validation, approval, activation, cost viewing and export separately. Use a transactional, versioned publication step after explicit authorized approval, with conflict checks at write time, idempotent import identity and an audit trail. Quote from effective versions on the server and keep approved booking cost snapshots separate from customer charge data. Record actor, reason and prior/new amounts for overrides. Apply approved retention and export policy, and verify repository, UI and API privacy with synthetic test inputs before any confidential upload.

## Remaining feature gaps and owner decisions

- Authenticated workbook import, publishing and auditing, server permissions, multi-user writes and production backup remain future work. The catalogue demonstrates manual synthetic staging. Live availability and supplier booking confirmation are outside scope.
- The engine checks aggregate capacity. Per-room guest assignment, child age bands, extra-bed price rules, supplement stacking and multiple supplement intervals are deferred. Use a documented manual estimate where the synthetic rate configuration cannot express the request.
- Owner decisions remain on GST treatment, discounts, cancellation fees, refunds, import/publishing roles, supplier-cost visibility, rate precedence and override approval.

## Modified files and Git

- Candidate replacements: `prototype/index.html`, `prototype/assets/prototype.js`, `prototype/assets/advanced-editor.js`.
- New module and tests: `prototype/assets/hotel-catalog.js`, `prototype/assets/hotel-catalog.css`, `tests/phase01fb1_logic.test.cjs`, `tests/phase01fb1_qa.py`.
- Reports and project memory: this report, `reports/ANTIGRAVITY-PHASE01FB1-QA-TASK.md`, `AGENT-RELAY.md`, `PROJECT-STATE.md`, `CURRENT-TASK.md`, `HANDOFF.md`, `DECISIONS.md`, `ROADMAP.md`, `CHANGELOG.md`.

Git remains on `main` at `d6a49a3eda6c91d32d970eaa0fe4b8ab1cfc7caa`. The changes are local, unstaged and uncommitted. Agent Relay write ownership is `NONE`. Original source, Bootstrap, CRM register assets, Docker and SQL are preserved. Await owner approval of the independent QA step.
