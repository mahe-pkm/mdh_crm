# Antigravity QA handoff — MDH Phase 01E

Wait for owner approval. Use the local workspace C:\Users\rough\Documents\Codex\MDH-CRM and the preview at http://127.0.0.1:8180/prototype/. The LAN preview may also be used on the same network at http://192.168.1.10:8180/prototype/. Recommended model: available Gemini Pro class, Medium reasoning or equivalent.

This is a focused independent read-only audit. Use synthetic data in disposable browser contexts. Read PHASE-01E-IMPLEMENTATION-REPORT.md, the original booking-form spec §§14–15 and pricing rules in source/mdh-codex-handoff/, and the evidence under reports/evidence/phase-01e/. The screenshots are desktop-allocations.png, mobile-allocations.png and desktop-review.png. Browser results are browser.json, targeted-results.json and focused-results.json.

1. Open an old scalar booking and a v1 candidate record. Reorder and remove primary and additional allocations. Reload the draft and confirm stable booking, reference and nested IDs. Inspect hidden-service retention, including switching types twice.
2. Exercise Hotel Only, Cab Only, Activity / Experience, Tour Package, Full Kerala Package and Custom Package, including confirmation blockers and field focus. Review repeatable rows, itinerary date exceptions, editable travel days, child age/unknown inputs, and explicit customer selection.
3. In both pricing modes, verify package/add-on and allocation links, duplicate/orphan rejection, exact INR/discount and credit, and exclusion of private cost and inactive rows. Inspect the customer-facing review for escaped text and absence of private notes.
4. Inspect 360, 390, 768, 1024, 1366 and 1440 CSS px. Check action reachability and focus while adding or moving rows. A physical device or a different rendering engine provides useful independent evidence.
5. Report actual outcomes with viewport, reproducible steps and screenshots. Keep source, Git, runtime configuration and databases unchanged. Treat pending policy or backend dependencies as feature gaps. Return one consolidated report and stop. Phase 01F remains a separate approval.
