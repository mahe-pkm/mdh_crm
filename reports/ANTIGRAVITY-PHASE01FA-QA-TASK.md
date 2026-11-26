# Antigravity QA task — Phase 01F-A

Wait for owner approval. Work read-only against C:\Users\rough\Documents\Codex\MDH-CRM and http://127.0.0.1:8180/prototype/. Recommended model: available Gemini Pro class, Medium reasoning or equivalent. Use only isolated synthetic browser data. See PHASE-01FA-IMPLEMENTATION-REPORT.md and evidence/phase-01fa/.

1. Exercise combined source/consultant/date/status/type/payment filters and reversed date feedback. Page through results and verify CSV returns every filtered match with formula-safe metadata and no extra private/contact fields.
2. Open a booking detail and then its customer profile. Verify nested Back, search filters/page restoration, edit/cancel and guard for unsaved changes.
3. Compare explicit links with legacy same-phone suggestions, including an explicit anchor and an unrelated legacy record. Ensure the potential match is separate from profile contacts, financial totals, and history. Test same phone with different explicit customer IDs.
4. Confirm booking IDs, missing legacy booking dates, passenger ages, nested IDs, active itinerary order and follow-up metadata. Verify all six booking types and that supplier costs, internal notes and driver mobiles never appear in these projections.
5. Check mobile and desktop controls, visible keyboard focus, semantic status badges, single select caret, overflow, console/network health, and recorded due/credit math. Prefer a physical device or different rendering engine for independent evidence if available.

Return one issue-by-issue QA report with exact steps and screenshots where useful. Keep project files, Git and runtime configuration unchanged. Do not start Phase 01F-B.
