# Phase 01F-A implementation report

**MDH_PHASE01FA_LOCAL_READY**  
26 November 2026, Asia/Kolkata  
Workspace: C:\Users\rough\Documents\Codex\MDH-CRM  
Local: http://127.0.0.1:8180/prototype/  
Direct LAN: http://192.168.1.10:8180/prototype/

## Integration result

Verified the supplied v0.3 candidate ZIP, ten manifest entries, the two working and Git replacement hashes, and that all four new paths were absent. Saved a recoverable prototype snapshot before integrating the six authorized files. The initial candidate passed eleven supplied browser cases. Kept the generated implementation and added stricter identity isolation, more complete read-only detail fields, and nested navigation.

| Area | Result |
|---|---|
| Register | Search matches name, normalized phone, WhatsApp, email, IDs/references and metadata. Type, status, source, consultant, travel overlap, booking dates and due/settled/credit filters combine. Reversed ranges show accessible visible feedback even when the extra filters are folded. Clear is always available. Pages clamp if the result changes. |
| Navigation | In-app Back restores filters, search, disclosure, page size and page after nested booking/profile views. Editor cancel preserves the register context. A saved record stays on the same filtered register when it still matches; otherwise it returns to the unfiltered register so the changed record remains visible. |
| CSV | Exports all matches across pages. Retains spreadsheet formula protection for text and preserves signed balance as a numeric value. Adds approved metadata and pax only. Phone, email, private notes and supplier costs are excluded. |
| Saved detail | Shows booking reference, status, contact snapshots, recorded booking/travel dates, adults, children, known ages, active allocations, ordered itinerary and stops, recorded finances, follow-up date/time/staff and the linked customer profile. Edit goes through the existing editor. No live payment, message or document actions were added. |
| Customer directory/profile | Search and paging, separate profiles, multiple explicitly linked bookings, recorded contact snapshots and exact booking value/paid/due/credit summaries. Legacy phone counterparts are marked as suggestions, with separate profiles and totals. Explicitly selected legacy anchors can link to the matching customer ID. A phone match alone does not add a record's contact data or balance to another profile. |
| Legacy and financial safety | Keeps storage key mdh-demo-v1, booking/customer keys, nested IDs and recorded paid values. New bookings/drafts stamp Asia/Kolkata creation date. Old missing dates stay unknown on display, CSV and subsequent edits. Due and credits remain separate and use integer paise. Read-only navigation does not write or migrate data. |
| Privacy | Customer projections omit supplier costs, private booking/follow-up/itinerary notes, and driver mobile. Public-facing text is escaped. The prototype has no production permission system. |

## Actual verification

| Test group | Status | Local evidence |
|---|---|---|
| Candidate manifest and baseline | PASS | candidate-integrity.json and prototype-before.zip |
| JS syntax plus logic and math | PASS | 38 CRM logic and 19 Phase 01E money/date assertions. crm-logic.txt and math.txt |
| Phase 01F-A browser | PASS, 15/15 | Combined filters, all-page export, separate legacy identities, exact credits, structured privacy, date metadata, keyboard focus, select appearance and layouts at 360/390/768/1024/1366/1440 px. phase01fa-results.json |
| Existing general browser | PASS, 22/22 | Six categories, edit/draft/reload, storage failures, dirty prompts, baseline views. browser.json |
| Phase 01D targeted browser | PASS, 10/10 | Status badges, select parity in Edge/Chrome, overflow and focus, date/state and accounts. targeted-results.json |
| Phase 01E editor browser | PASS, 5/5 plus supplied candidate scenario | Legacy and nested allocation compatibility, itinerary, exact pricing, privacy, responsive editor. focused-results.json and candidate.txt |
| Phase 01E closure browser | PASS, 2/2 | Activities label and linked-charge switching/persistence. closure-regression.json |
| Local and direct LAN from host | PASS | Local HTTP 200 and LAN browser checks at a mobile viewport for details and profile. lan-smoke.txt |
| Original archive | PASS | 43 checksums and all 44 original ZIP files equal byte for byte. source-integrity.txt |
| Unaffected systems | NOT RUN | Independent audit, separate physical-device network access, Firefox/Safari, database/infra QA and production services. No Phase 01F-B. |

Total: 55 browser regression cases, 57 logic and math assertions, plus the direct LAN smoke test. Browser cases used fresh contexts with synthetic data. Browser regression harnesses recorded no console errors or failed requests for passing cases. Evidence files above are under reports/evidence/phase-01fa/. Representative screenshots are register-1440.png, register-390.png, booking-detail.png and customer-profile.png.

## Remaining specification gaps and decisions

- Standalone authoritative customer CRUD, contact changes, privacy/retention, access control, and audit require backend work. Grouping suggestions are not identities.
- The finance views reflect recorded demo paid values. Receipt/refund and payment ledgers, actual follow-up/reminder delivery, authoritative cancellation, messaging and documents are deferred. GST, refund/discount approvals, consultant visibility and other owner decisions remain in original docs/15.
- State restoration is for in-app navigation. Browser history routing, backend filtering and persistent shared profiles are outside this slice. The direct LAN preview was checked from the host; cross-device access was not verified. The earlier separate public tunnel was not updated for this local-only phase.

## Modified files and Git

- Working source: prototype/index.html, prototype/assets/prototype.js, prototype/assets/crm-register.js and prototype/assets/crm-register.css.
- New tests: tests/phase01fa_logic.test.cjs and tests/phase01fa_qa.py. Existing test sources were preserved.
- Project memory: AGENT-RELAY.md, PROJECT-STATE.md, CURRENT-TASK.md, HANDOFF.md, DECISIONS.md, CHANGELOG.md, README.md and ROADMAP.md.
- Reports: this report and ANTIGRAVITY-PHASE01FA-QA-TASK.md. Evidence remains Git-ignored.

Git remains on main at af39d6bab8f3d96cbc23435ba747772094744a81, with Phase 01F-A unstaged and uncommitted. No push, deployment, backend or schema change. Original archive, advanced editor, Bootstrap, base CSS and Docker configuration remain unchanged. Agent Relay is APPROVAL_PENDING with write ownership NONE. Next: owner approval for focused, independent Antigravity QA.
