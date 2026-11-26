# Independent QA handoff for Phase 01F-B4

Recommended environment is Gemini Pro-class with Medium reasoning. Owner approval precedes the independent pass. This handoff is for inspection and reporting. Agent Relay write ownership is NONE.

## Review target

- Use the uncommitted Phase 01F-B4 workspace based on `bdfaede2b4a72a8ae7fa63973c46d695e85ba84c` and the [localhost preview](http://127.0.0.1:8180/prototype/).
- Read `PHASE-01FB4-IMPLEMENTATION-REPORT.md`, `CURRENT-TASK.md`, `DECISIONS.md` and the calendar and reminder source specification indexed by `SPECIFICATION-INDEX.md`.
- Use only synthetic data and an isolated browser context. Keep the existing listener and network configuration. LAN is deferred.
- Evidence is in `reports/evidence/phase-01fb4/`, including per-case browser results, responsive captures, archive integrity and the recoverable pre-change ZIP.

## Focused revalidation

1. Exercise month, week, day, default and custom agenda. Apply combined filters, clear them, reject a reversed range, open the source booking and cancel back to the same filter/range context.
2. Compare category-aware travel, hotel, vehicle, driver, activity and itinerary projections to the source. Check timezone-independent calendar selection, midnight boundaries, cancelled rows, multi-day transport and the existing overlap warning in the editor. Check legacy missing dates and stable nested IDs.
3. Exercise Pending, Snoozed, Completed and Cancelled task states, including date-only and timed overdue boundaries. Verify the original date, historical visibility, an undated balance in Unscheduled, an explicitly dated due balance, dated credit in history and pending confirmations without invented deadlines.
4. Save a synthetic change in a second tab while the calendar is open, then repeat with an unsaved editor open. Inject a browser storage write failure in the isolated context and check that the form and persisted data survive, then retry.
5. Change an operational field on a booking with saved charges, a payment, hotel rate snapshot, transport estimate history and an itinerary/package snapshot. Compare relevant stored values before and after. Inspect calendar cards, follow-up cards and the branded preview for private contact, licence, supplier cost, estimate reason and internal-note leakage.
6. Check keyboard navigation, focus, native selects, calendar and queue actions, clipping and overflow at 360, 390, 768, 1024, 1366 and 1440 px. Verify console and network health. Regression-smoke all six categories and the hotel, transport, CRM and itinerary entry points.

Record each case as PASS, FAIL, BLOCKED or NOT RUN, with the actual browser, viewport, reproduction and evidence. Identify priority and impacted data or workflow for any defect. Record unsupported functionality as a feature gap and preserve the owner approval checkpoint. Phase 01F-C and backend work require separate authorization.
