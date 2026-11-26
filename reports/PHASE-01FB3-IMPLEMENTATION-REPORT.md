# Phase 01F-B3 implementation report

**MDH_PHASE01FB3_PARTIAL_READY**

26 November 2026, Asia/Kolkata

The itinerary migration passed served-site browser acceptance on localhost. The previous direct LAN address is no longer assigned to this workstation. The runtime rejected the command to start a prototype-only listener on the current Wi-Fi address, so LAN continuity is pending. The working application remains available at http://127.0.0.1:8180/prototype/.

## Integrated behaviour

- All 71 stable sightseeing IDs and source text fields match the local itinerary archive pinned at `d0b5aa02bab8cb724009b66a48ee5e1fe81976e6`. Destination and direction labels match the source groups. Munnar has 55 places, Cochin 6 and Thekkady 10 across seven directions. Duplicate names retain separate IDs. Sightseeing search, filters and archive/restore preserve the original source records. Raw descriptions are marked unreviewed and omitted from customer output. The mismatched Mattupetty/Kundala wording remains a source editorial item.
- Package and activity catalogues use the versioned local key `mdh-demo-packages-v1`. Package versions retain ordered days and stops. A selected package explicitly copies itinerary rows into an empty itinerary with dates covering all days. Existing days, stops and manual text remain intact. Copied rows have independent IDs and a saved template version. Archive and later versions leave saved bookings intact. Activity selection copies identity and location only. An activity with an existing linked activity charge requires deliberate unlinking or a new allocation.
- Manual stops and custom booking edits remain available. Creating, applying or archiving a template creates no customer charges, room reservations or vehicle assignments. Hotel and vehicle preferences are private reference text. Existing itemized charges, payment balances, customer identity, hotel rate snapshots and transport cost decisions survived a focused save and reload.
- The branded preview reads saved bookings. It uses the four original MDH brand assets unchanged and has keyboard entry and return focus. It presents approved booking fields and escapes customer and stop text. Raw catalogue descriptions, hidden/cancelled services, private supplier values, driver details, internal notes and unreviewed descriptions do not leak into the preview. Activated preferences, hardcoded financial terms and actual delivery remain outside this phase.
- Corrections after candidate integration hardened catalogue validation, retained legacy stops-only itinerary days in the preview, reused category-aware trip dates, improved keyboard focus and mobile controls, and scoped linked-charge protection to the activity service. Existing hotel and transport implementation files were preserved.

## Actual verification

| Check | Outcome |
|---|---|
| Candidate ZIP, baseline, pre-change snapshot | PASS. 19 manifest hashes, 4 exact baseline replacement hashes and the recoverable snapshot verified. |
| Original and itinerary archives | PASS. Original CRM archive verified 43 hashes and all 44 members byte for byte. Separate pinned itinerary ZIP passed CRC, complete field/group equivalence for all 71 rows, and byte equality for all four brand assets. Existing itinerary repository was left untouched. |
| JavaScript and logic/math | PASS. Seven scripts parsed. 37 migration scenarios and 121 prior transport, hotel, pricing and CRM checks. |
| Supplied candidate browser cases | PASS 8/8 on the served preview before the refinements. |
| Final migration and prior browser coverage | PASS 101/101 unique cases after eight focused rechecks. Migration 14, transport 15, hotel 13, general 22, Phase 01D 10, Phase 01E 8, CRM 19. All six categories, archive/reload, storage failures, stale masters, version snapshots and finance/privacy were exercised. |
| Initial consolidated run | 93 PASS and 8 FAIL. Three image checks queried resource timing before the files finished loading. Five legacy cases timed out during parallel startup. The image tests now wait for the resources. All eight isolated rechecks passed. Original results remain in the evidence. |
| Layout, accessibility and assets | PASS Edge at 360, 390, 768, 1024, 1366 and 1440 px and Chrome at mobile width. Checked horizontal overflow, tab order, visible focus, single select caret, sampled 44 px controls, actual local brand loading and console/network health in passing cases. Inspected rendered screenshots. |
| Localhost preview | PASS from host Edge at 390 px. The catalogue and branded preview loaded and eight served files matched disk byte for byte. |
| LAN continuity | BLOCKED. Previous IP `192.168.1.10` timed out and the current Wi-Fi IP `10.152.33.134` had no listener on 8180. Existing app binding is localhost plus the old LAN address. The runtime policy rejected starting a LAN-only preview listener. A separate physical device was NOT RUN. |
| Mocked DOM smoke, database, Docker infrastructure and independent QA | NOT RUN in this phase. Served browser tests were used for acceptance. |

Full results are in `reports/evidence/phase-01fb3/final/browser-results.json`. Per-suite data, focused rechecks and screenshots are also retained. Recovery `reports/evidence/phase-01fb3/before-integration.zip` has SHA-256 `00cf18d74e27c73c37a12c7fe3d56d369c62ebede4c3f31ac2bce59c8c18c62c`.

## Remaining gaps and owner decisions

Restore an approved local-network listener on the current network before a separate-device test. Owner review is needed for verified attraction copy, commercial text, branding publication, tax, payment instructions and cancellation policies. Authenticated storage, catalogue permissions, multi-user concurrency, server-side audit and document delivery remain future work. Print pagination was outside acceptance. The prototype contains fictional booking data.

## Git and handoff

Local `main` remains at `dcf6f2b3664b831a129fd879ef1c57f8fd1cabf5`. Work is unstaged and uncommitted. Candidate replacements are `prototype/index.html`, `prototype/assets/prototype.js`, `advanced-editor.js` and `crm-register.js`. New files include the package module, sightseeing data, four brand assets and the three supplied test entry points. Existing browser tests were updated for the now-functional Packages page and revised reset description. Project memory and both Phase 01F-B3 reports were updated. Agent Relay ownership is NONE. Independent QA awaits owner approval.
