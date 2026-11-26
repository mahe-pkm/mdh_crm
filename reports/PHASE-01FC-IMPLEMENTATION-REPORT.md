# Phase 01F-C implementation report

26 November 2026 · Munnar Dreams Holidays CRM

**MDH_PHASE01FC_LOCAL_READY**

The finance prototype passed served-site verification with synthetic data at [localhost](http://127.0.0.1:8180/prototype/). The approved baseline was `1a862fc60a23fc2b0ab07f9b3a45995521a01be1`. Changes are local, unstaged and uncommitted. Separate-device LAN remains deferred.

## Financial data flow and accepted behavior

| Area | Verified implementation |
| --- | --- |
| Legacy opening and receipts | Existing paid stays editable until the first financial entry. An explicit acknowledgment preserves it in paise as an undated, unreconciled opening amount, without fabricating receipts. New dated receipts retain stable IDs, method, reference and internal notes. The booking editor paid field becomes read-only. Reload reconstructs the shared paid projection from opening plus receipts and corrects a stale compatibility value. |
| Balances and operational views | Positive outstanding and credit are separate. Existing explicit payment due dates are preserved and gate the overdue projection. The consolidated run checked the booking register, customer profile, dashboard, calendar, payment follow-ups and branded itinerary against the same locally stored receipts. |
| Recoverable writes | The shared booking write checks the current stored snapshot and uses a browser lock where available. An unsaved stale financial form cannot overwrite a newer record. A failed write keeps the form open. A successful write followed by a synthetic interruption replays the same ID once. Repeat method/reference within the receipt or settlement history for the same booking is rejected. An exact replay retains the original timestamp and estimate capture. |
| Expenses and supplier account | Internal categories and optional hotel/cab estimate links are stored on the expense. Legacy and nested allocations use existing category and ID normalization. An estimate stays historical evidence and never posts an expense. Separate settlement records reduce only an explicitly recorded obligation. Partial settlement, outstanding payable, duplicate reference rejection and over-settlement checks passed. Hotel rate and transport estimate histories remain private. Neither expense nor settlement changes charges or customer paid. |
| Booking-date report | A current balance snapshot, with booking date, consultant, type and status filters. Records with unknown dates are included only when date bounds are absent. The displayed population and filtered CSV agree. Outstanding, overdue, credit, known estimates, recorded expenses and payable remain distinct. Default reporting scope includes all statuses and is labelled. |
| Transaction-date report | Period rows use entered transaction dates. Undated opening paid is excluded. Receipts, expense recordings and supplier settlements are separate. Receipts less settlements is labelled partial cash movement. Cost coverage and contribution measures are explicitly incomplete. Existing booking exports remain available. |
| Privacy and exports | Finance CSV is internal and excludes customer contact, supplier private notes and payment references. Text cells escape spreadsheet formula prefixes. Negative currency stays numeric, and currency cells do not wrap. Customer review, branded itinerary and operational views consume customer totals and balance without exposing supplier estimates or finance history. |
| Reset and accessibility | Sample reset removes synthetic finance with booking records. It preserves the catalogue storage for hotel/rates, fleet/drivers, and package/activity/sightseeing. At all required widths, the browser exercised focus, labelled native controls, aligned form fields and keyboard scrolling of wide tables, with no page overflow. Small-screen actions and key fields met the 44 CSS px target where checked. |

## Actual verification

- **PASS** Candidate ZIP CRC and 13 SHA-256 manifest entries. The three replacement baseline hashes matched the committed blobs and the clean working files. Candidate SHA-256 `d262bc0c35dbedd94a3f28a55919c692a9d9a5371817bf3a7179af89e87d8605`.
- **PASS** 56 finance assertions plus 204 existing logic/math checks across six suites. Four changed JavaScript modules passed syntax checks. Both new Python scripts compiled.
- **PASS** 137 consolidated browser cases after targeted reruns. The Phase 01F-C suite recorded 15 passing cases against the served site. The closure and historical suites covered all six booking categories, CRM, operations, transport, hotel, itinerary, storage, accessibility and earlier pricing. The console and failed-request assertions passed. The two posted-state screenshots also passed their supplemental served-site assertions.
- **PASS** Accounts and Reports inspected at 360, 390, 768, 1024, 1366 and 1440 px. Visual review found a clipped date-basis option and currency digits wrapping. The final UI uses shorter basis labels and keeps currency amounts together in a horizontally scrollable table. Finance was retested at all six widths after the visual correction.
- **PASS** Original source manifest matched all 43 SHA-256 entries. All 44 original archive paths, including the manifest, matched byte for byte.
- **FAIL during development** The first extended finance run exposed fixture assumptions about booking selection after reload and pointer-triggered focus. A later responsive assertion sampled two positions on different animation frames and was corrected to measure both fields atomically. The consolidated transport suite initially rejected the updated Reset accessible description. Its expectation now checks the added disclosure about finance data and continues to verify catalogue preservation. The affected suites were rerun. Final evidence records zero failed or blocked cases.
- **NOT RUN** Separate-device LAN and physical devices, production workflows, payment processors, backend or database application tests, and candidate mocked-storage smoke. Actual served-site acceptance was used. No Phase 01F-D work was started.

Recoverable snapshot `reports/evidence/phase-01fc/before-integration.zip`, SHA-256 `6d6decdacbb5a0273ee2f562b616dc57c0322d934fbcca95c9b5d5bafbf07498`. Evidence includes `candidate-integrity.json`, `source-integrity.txt`, `logic/`, `final/`, `transport-retest/`, `final-ui-verified/`, and `captures/`. `browser-results.json` maps final cases to their runs while retaining the initial consolidated exit codes.

## Remaining decisions and limitations

Browser-local v1 history is a synthetic workflow. The opening acknowledgment is a preview convention. Real reconciliation, import provenance, refunds, reversals, supplier deposits, allocation of one external reference across multiple obligations/bookings, discount/tax rules, cancellation, expense approval and accounting recognition require owner decisions. An entry ID deduplicates retries within the open form. Separately entered references are checked within one booking and entry type. Matching blank-reference transactions across forms or browsers requires future reconciliation rules. Use the current reports for prototype comparisons. They do not represent actual financial statements or historical as-of balances.

Durable multi-user transactions, authorization, staff audit records, expense allocation, receipt/PDF issue, authentication of exports and any new backend work remain deferred. Cost estimates and recorded costs are reported on separate bases. No supplier liability or customer charge is inferred from a saved estimate.

The next checkpoint is owner approval for independent Antigravity QA using a Gemini Pro-class model at High reasoning. Agent Relay write ownership is NONE.
