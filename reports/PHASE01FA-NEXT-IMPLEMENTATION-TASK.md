# Phase 01F-A Next Implementation Task — Targeted Corrections

- **Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`
- **Recommended Agent:** Codex (High reasoning effort)
- **Prerequisite:** Owner approval of `reports/ANTIGRAVITY-PHASE01FA-QA-REPORT.md`
- **Scope:** Working prototype only (`prototype/assets/crm-register.js`, `prototype/assets/advanced-editor.js`). Do not modify `source/`, `compose.yaml`, or database schemas.

## Corrections Required

1. **`MDH-QA-01FA-01` (P2) — Exclude Cancelled Allocations from Active Services & Customer Review:**
   - In `prototype/assets/crm-register.js` (`services()`) and `prototype/assets/advanced-editor.js` (`renderReview()`), exclude allocation rows where `String(row.status || "").toLowerCase() === "cancelled"` so cancelled hotel/vehicle/activity rows do not appear under **Active travel services** or in **Local booking review**.
2. **`MDH-QA-01FA-02` (P3) — Fix Date-Range Spacing in Customer Profile History:**
   - In `prototype/assets/crm-register.js`, add spaces around `"to"` / `"To"` in the Customer Profile **Bookings and trip history** date range (e.g., `2026-11-28 to 2026-12-04` instead of `2026-11-28To 2026-12-04`).

## Verification

- Add/update a test case in `tests/phase01fa_qa.py` confirming a `cancelled` hotel allocation is omitted from **Active travel services** on Booking Detail and **Local booking review**.
- Re-run `tests/phase01fa_qa.py`, `tests/phase01fa_logic.test.cjs`, and `tests/verify_sources.py`.
