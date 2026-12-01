# MDH roadmap

The local phases are approval gates. Original milestone acceptance remains in source/mdh-codex-handoff/docs/14_IMPLEMENTATION_ROADMAP.md.

| Phase | Original milestone | Dependency | Deliverables and required checks | Agent and effort |
|---|---|---|---|---|
| 00 Readiness | 0, infrastructure | Owner approval and Docker | Local health, PDO, isolated schema/seed results and governance | Codex High |
| 01 Frontend prototype | UI slices of 2–7 | Phase 00 | Complete synthetic screens and browser acceptance, independent QA and owner review | Antigravity Gemini Pro class High; Codex High after approval |
| 02 MVC/database | 0, remainder | Phase 01 approval | Routing/config/logs/health, migration runner with clean and repeated applies | Codex High |
| 03 Authentication and roles | 1 | MVC/DB | Staff auth and admin CLI, direct API permission and session checks | Codex High |
| 04 Bookings and CRM | 2 | Roles and UI contract | Customer matching, drafts, search and stable concurrent booking IDs | Codex High |
| 05 Finance | 3 | Booking and roles | Charge, receipt/refund and expense services, decimal and reconciliation tests | Codex High |
| 06 Calendar and follow-ups | 4 | Booking and finance events | Linked events, reminder worker, duplicate/retry checks | Codex High |
| 07 Travel operations | 6 | Booking/calendar | Fleet, drivers, hotels, packages and itineraries, conflict and privacy checks | Codex High |
| 08 Communications, documents and reports | 5 and 7 | Booking, finance and operations | WhatsApp manual send, SMTP, PDFs, audit and report reconciliation | Codex High |
| 09 Release readiness | 8 | Functional phases | Role/security and performance review, legacy rehearsal, backup restore and UAT | Codex and independent QA High |

Every phase requires owner approval to begin and owner review of its evidence before the next one.

## Complete Phase 01 after owner approval

1. **Independent QA.** Reproduce Codex cases, inspect visual and keyboard behavior, then agree defect priorities and any unresolved business inputs.
2. **Booking editor.** Fill category-specific confirmation requirements in docs/02. Add mock repeatable rooms/vehicles/activities, day and stop editing, draft metadata and action previews. Verify the six paths against the wireframe, including hidden values, ordering, drafts and pending itinerary.
3. **Register and linked views.** Add date, consultant, source and payment-due filters, pagination, customer history and duplicate hints, and calendar/follow-up detail. Verify links, filter/export agreement and empty states.
4. **Finance and operational previews.** Use fixtures to demonstrate package vs itemized totals, receipts/refunds, private cost boundaries, communication and document previews and prioritized module screens. Verify accurate demo labels, calculation examples and that private fields stay out of customer previews.
5. **Exit review.** Re-run browser and accessibility checks, review exceptions and map UI payloads to the supplied API/schema. Request Phase 02 approval separately.

## Phase 01D correction checkpoint

QA-001 through QA-009 passed Codex verification. The next recommended review is the owner-approved independent Antigravity revalidation described in reports/ANTIGRAVITY-REVALIDATION-TASK.md. Phase 01E remains a separate approval checkpoint. Keep repeatable allocations, structured itinerary work and backend services in their planned increments.

## Local baseline checkpoint

Phase 01D is closed on the initial local Git baseline. The owner can now review the Phase 01E source handoff. Advanced editor work stays pending separate approval.

## Phase 01E checkpoint

Advanced editor integration and local acceptance are complete. Review the focused Antigravity QA task before authorizing further work. Phase 01F and production integrations remain separate.

## Phase 01E closure checkpoint

Phase 01E is closed at the local checkpoint. The Phase 01F source handoff proposes register/detail/customer history first, then catalogues and calendar/follow-up views, then synthetic finance/reporting and communications/document previews. Proceed only after owner approval.

## Phase 01F-A checkpoint

Register, detail and customer CRM are closed on the local Git baseline after independent QA corrections. Phase 01F-B1 is Hotel Master and B2B Rate Management. Review the GPT source handoff and authorize any candidate separately. Later catalogues and operational previews remain separate.

## Phase 01F-B1 checkpoint

Synthetic hotel rate management and booking integration are ready for owner-approved independent Antigravity QA. Review the implementation report and proposed authenticated supplier import workflow before any later scope. Phase 01F-B2 requires separate authorization.

## Phase 01F-B1 closure checkpoint

Independent hotel QA is accepted and the local baseline is verified. Phase 01F-B2 is the vehicle and driver management candidate. Review the verified transport source handoff before authorizing implementation.

## Phase 01F-B2 checkpoint

Transport master and booking allocation acceptance passed in the synthetic local prototype. Independent Antigravity QA requires owner approval. Later module work and all authenticated scheduling and finance features remain separate.

## Phase 01F-B2 closure and Phase 01F-B3 direction

Independent transport QA is accepted and its three follow-ups passed. Review the Phase 01F-B3 source handoff before authorizing implementation.

Use selective migration from [MDH_Itinerary](https://github.com/mahe-pkm/MDH_Itinerary) at `d0b5aa02bab8cb724009b66a48ee5e1fe81976e6`. Reuse the 71 owner-identified sightseeing records, migrate destination and direction selection into the CRM booking editor, adapt the branded customer itinerary, and develop reusable package and activity management. CRM remains authoritative for customers, bookings and finance. Keep HTML, Bootstrap, vanilla JavaScript, PHP and MySQL. React, Tailwind and Vite are outside the approved architecture. Exclude hardcoded banking data, tax percentages, cancellation policies and unverified claims.

## Phase 01F-B3 checkpoint

The itinerary migration passed local browser acceptance and awaits owner review and independent QA. Restore approved LAN access for the workstation's current network before physical device checks. Later work requires separate authorization.

## Phase 01F-B3 closure and Phase 01F-B4 direction

The itinerary baseline passed both focused corrections. Review the Phase 01F-B4 operations calendar source handoff before authorizing a candidate. Derive operational views from booking and allocation sources. Separate-device LAN verification remains deferred.

## Phase 01F-B4 checkpoint

The calendar and follow-up prototype passed local browser acceptance and awaits owner approval for independent Antigravity QA. Shared scheduling, persisted audit history, staff roles and reminder delivery remain future scope. Separate-device LAN is deferred. Phase 01F-C requires separate authorization.

## Phase 01F-B4 closure and Phase 01F-C handoff

The two accepted independent QA findings are closed and the localhost baseline is verified. Phase 01F-C is Finance and Reporting. Use the verified source handoff to review payment reconciliation, supplier cost separation and reporting gaps before authorization. Separate-device LAN remains deferred.

## Phase 01F-C checkpoint

The Finance and Reporting prototype passed localhost acceptance and awaits owner approval for independent Antigravity QA. Full reconciliation, approval controls, durable audit and authenticated persistence remain future scope. Separate-device LAN is deferred. Phase 01F-D requires separate authorization.

## Phase 01F-C closure

Phase 01F-C is closed locally. Phase 01F-D is the proposed document, communication and administration increment. LAN is deferred.

## Phase 01F-D

Phase 01F-D passed local acceptance. Independent QA awaits owner approval. Phase 01G requires separate authorization.

## Phase 01F-D closure

Phase 01G read-only master frontend QA awaits owner approval.

## Phase 01G

The local correction round is complete. Final independent revalidation awaits approval before any later milestone.
