# MDH Phase 01D QA corrections report

**Status:** MDH_PHASE01D_CORRECTIONS_READY  
**Date:** 26 November 2026, Asia/Kolkata  
**Workspace:** C:\Users\rough\Documents\Codex\MDH-CRM  
**Running preview:** http://127.0.0.1:8180/prototype/

All nine Antigravity issues are resolved within the approved browser prototype. The existing 22 browser regression cases passed in Edge 158. Nine targeted Edge cases and a Chrome 157 select case passed. Following visual inspection, the targeted tests passed again with an added assertion that every chart track shares the same horizontal scale.

## Issue resolutions

| Issue | Status | Root cause, correction and verification |
|---|---|---|
| MDH-QA-001 Booking references | RESOLVED | Internal IDs were rendered directly. At 1440 px the baseline table was 1282 px wide inside a 1108 px region. The register and editor now show stable readable DEMO references, while actions retain the original keys. A backward-compatible read adapter assigns missing references and repairs duplicates without resetting storage. First successful save persists them. Search accepts both identifiers and CSV retains the old id column and adds reference. Tested legacy unknown-property preservation, edit/reload, uniqueness across two Edge tabs, and zero table scrolling at 1366 and 1440 px for test records. |
| MDH-QA-002 Travel dates | RESOLVED | Schedule views used only the generic start field. One resolver now supplies register, dashboard, calendar, search, CSV and customer history. It uses hotel check-in/out, local activity event date, and applicable travel dates. Custom uses active travel or the earliest dated selected service when travel has no start. A known legacy hotel sample is adapted from its original date fields. Tested all six types, stale hidden dates, missing and invalid dates, a partial legacy record, activity at 00:01, and November/December placement. Date-only strings stay on their original calendar day. |
| MDH-QA-003 Confirmation validation | RESOLVED | A hotel booking could be confirmed with no hotel or dates. Confirmed, Advance paid, On trip and Completed now enforce the relevant §15 checks. Cab requires a pickup/service date and explicit demo cab charge; hotel requires a property and ordered check-in/out; activity needs the activity, date/time and participants; Tour and Full Kerala require travel dates and itinerary text or an explicit pending flag. Custom uses the common rules. Cancelled requires a reason and date; Lost requires a reason. Required indicators update with type and status, errors open their sections and focus the first field, and failed validation keeps entries. Incomplete drafts remain saveable. Tests confirmed hidden service values do not block an unrelated booking or change its due/credit. |
| MDH-QA-004 Select alignment | RESOLVED | Native selects varied by browser. The independent screenshot shows a wrapped caret; the local Edge baseline measured a 39 px select against a 37 px text input. One shared select wrapper positions a single caret and uses the same control height as text inputs. Verified form and toolbar controls at desktop and mobile in Edge and Chrome. |
| MDH-QA-005 KPIs and chart | RESOLVED | Narrow equal-width cards wrapped amounts, and chart labels had no per-bar alignment. Monetary cards keep full INR values, and the chart aligns labelled bars and exact text values on one shared scale. Zero values have no fill. Tests check six widths, track alignment and the exact aggregate ₹10,00,00,00,000.25, collected ₹0.10 and due ₹10,00,00,00,000.15. |
| MDH-QA-006 Visual consistency | RESOLVED | Status pills shared one color, nav icons duplicated, and the header ended in a middot. Existing lifecycle labels and the Draft label now use six reusable tones. Sixteen distinct icons have a shared size and stroke. Tests check all 11 labels, unique icon paths and the clean header. |
| MDH-QA-007 Responsive usability | RESOLVED | The baseline reproduced the undersized mobile controls. The fractional overflow in the independent report did not recur in the same Edge baseline probe. Targeted sizing checks now verify root and component bounds to within 0.05 px across all six widths, without hiding root overflow. The register can scroll within its own keyboard-focusable region at narrow widths. The mobile header, toolbar and calendar controls tested at least 44 × 44 px, and Escape restores drawer toggle focus. |
| MDH-QA-008 Contrast | RESOLVED | The original muted and table heading colors measured below 4.5:1 in the audit. Rendered ratios after correction: muted 6.357:1, headings 6.469:1, badges at least 7.592:1, invalid message 8.975:1, focused form outline 6.280:1, and the text of the disabled service option 6.904:1. This is a targeted contrast check. |
| MDH-QA-009 Operations visibility | RESOLVED | Customer cards linked only the first booking, follow-up dates were hidden, and accounts lacked context. Each known customer group now lists all matching bookings. Follow-ups shows and exports its date. Accounts summarizes net paid, amount due and customer credit for the displayed rows, using existing stored values. Browser checks verify multiple links, the exported date and filter-sensitive paise totals. |

## Evidence and verification

- **PASS:** JavaScript syntax, original 22 Playwright cases in Edge, nine targeted Edge cases, and select parity in Chrome. No console errors or failed requests were reported by the final browser checks. See evidence/phase-01d/browser.json, targeted-results.json, regression-run.txt and targeted-run.txt.
- **PASS:** Responsive verification at 360, 390, 768, 1024, 1366 and 1440 CSS px. See before/after register, dashboard, editor and mobile screenshots under evidence/phase-01d/. The before/after probes use synthetic fixtures selected for each defect. The original Antigravity screenshots remain available under evidence/antigravity/.
- **PASS:** The pre-change ZIP contains seven working prototype files and the previous Agent Relay record. Matching SHA-256 values were checked on extraction from the ZIP. snapshot-baseline.json includes the hashes, real Git inventory and previous test record.
- **PASS:** The preview returned HTTP 200. All 43 manifest entries passed and all 44 archived files matched their original ZIP bytes. Database and Docker infrastructure tests were **NOT RUN** in Phase 01D because the correction changed only browser behavior.
- **NOT RUN:** Original Antigravity revalidation, Firefox, Safari, physical-device and assistive-technology review. Targeted contrast and focus checks do not constitute a complete accessibility audit.

## Decisions and remaining feature gaps

- Display references are local demo identifiers. The browser serializes writes with Web Locks where available. The two-tab acceptance check ran in Edge. Separate browser profiles and production-wide numbering remain outside the local model.
- The legacy reference migration is lazy. It derives the same mapping from existing order on read and commits references on the next successful write. An unreadable storage value is still preserved until the user explicitly resets it.
- The Cab charge is a standalone confirmation input for the current demo. The browser leaves the existing entered booking total and net paid amount as the basis for calculations; it neither adds the Cab charge to the total nor uses hidden service values. No new refund or advance policy is inferred.
- **FEATURE_GAP:** The server booking sequence and customer matching/merging belong to Phase 04. A linked charge line, receipts/refunds and payment reconciliation belong to Phase 05. Multiple allocations and structured itinerary records belong to Phase 07. Linked reminders and scheduled events belong to Phase 06. Rich mock screens can be considered in a separately approved Phase 01 increment.
- **FEATURE_GAP:** Production lifecycle history, authorization, and date overrides with reason are deferred to their original milestones. The prototype rejects inconsistent visible date ranges. Existing records can be viewed without modification, and an older incomplete booking must meet the current rules when saved in a confirmation state.

## Files, Git and next checkpoint

- Working prototype: prototype/index.html and prototype/assets/prototype.css, prototype/assets/prototype.js.
- Verification: tests/browser_qa.py and tests/phase01d_qa.py. The original suite still runs 22 cases. Its customer-card locator reflects the revised UI and its context helper supports multi-tab verification.
- Project governance: AGENT-RELAY.md, PROJECT-STATE.md, CURRENT-TASK.md, HANDOFF.md, DECISIONS.md, ROADMAP.md, CHANGELOG.md and README.md.
- Reports: PHASE-01D-QA-CORRECTIONS-REPORT.md, ANTIGRAVITY-REVALIDATION-TASK.md and the evidence directory.

Git remains on main with no commits, staged changes or configured remote. Existing untracked work is preserved. Agent Relay status is APPROVAL_PENDING and write ownership is NONE at handoff. No local execution blockers remain.

Next: owner approval for a focused read-only Antigravity revalidation using an available Gemini Pro-class model with Medium reasoning or equivalent. The preview remains running. Phase 01E was not started.
