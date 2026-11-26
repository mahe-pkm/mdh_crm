# MDH CRM — Phase 01F-B4 Independent Operations Calendar QA Report

**Final Status:** `MDH_PHASE01FB4_QA_APPROVED`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Preview:** `http://127.0.0.1:8180/prototype/`

---

## 1. Executive Summary

An independent, read-only QA audit of Phase 01F-B4 (**Operations Calendar**, **Follow-up Lifecycle**, **Payment Due Projections**, and **Dashboard Operations**) was conducted against `http://127.0.0.1:8180/prototype/` in an isolated browser context using synthetic data only, alongside independent execution of `node tests/phase01fb4_logic.test.cjs` (`45/45 PASS`).

**Overall Result:** **PASS** across all calendar, scheduling, follow-up, payment-due, dashboard, privacy, accessibility, and responsive (`360px`–`1440px`) requirements (`0` P0/P1/P2 defects, `0` console errors, `0` failed network requests). Two minor P3 polish observations are recorded below.

---

## 2. Actual Test Results Summary

| Area | Status | Evidence & Notes |
|---|---|---|
| Operations logic suite (`node tests/phase01fb4_logic.test.cjs`) | **PASS (45/45)** | All 45 checks passed (IST boundaries, Monday-start week, midnight `00:00` exclusive vs `00:01` inclusive, category-aware projections, snooze/complete/cancel, undated due, credit exclusion, privacy, cross-booking conflicts). |
| Calendar views, navigation & filters | **PASS** | Month (Monday-first), Week, Day, and Agenda (default + custom range, reversed range rejected) verified; `Previous`/`Next`/`Today`/`Jump to date` and combined filters (`Event type`, `Staff`, `Booking type`, `Status`, `Search`, `Historical` toggle) verified; `Open source booking` -> `Cancel` preserves Calendar view, range, and filters. |
| Overnight boundaries & exclusions | **PASS** | Leg ending `2026-12-11T00:00` excluded from `Dec 11`; leg ending `2026-12-13T00:01` included on `Dec 13`; cancelled allocations and Cancelled/Lost/Draft bookings excluded from active operational views (`25` active vs `33` with history toggle). |
| Transport conflict & operational warnings | **PASS** | Overlapping `DEMO-005`/`DEMO-006` legs surfaced `Vehicle and Driver conflict` and `Assignment conflict` badges; adjacent windows (`12:00`–`14:00`) and cancelled legs caused no conflict; incomplete/zero-duration windows flagged `Review required`. |
| Follow-up lifecycle | **PASS** | `Open` (`13`, `2` overdue), `Overdue`, `Unscheduled`, and `History` queues verified; `Snoozed` without date blocked; valid snooze (`2026-12-08`) preserved original `Next follow-up` (`2026-11-26`); `Completed` & `Cancelled` moved tasks out of `Open` (`13` -> `11`) into `History` (`6` -> `8`) and persisted across reload. |
| Payment follow-up accuracy & financial immutability | **PASS** | Dated due (`DEMO-005` `2026-11-25` -> `Overdue`; `DEMO-004` `2026-12-05` -> `Pending`), undated positive balances (`DEMO-001`, `DEMO-002`, `DEMO-006` -> `Unscheduled`, NOT overdue), and settled/credit (`DEMO-007`, `DEMO-008` `Credit ₹2,000.00` -> no active payment due) verified. Follow-up edits left selling (`50000`), paid (`20000`), due (`₹30,000.00`), hotel costs (`9876`/`5432`), and transport estimate (`4567`) untouched. |
| Dashboard & privacy | **PASS** | Dashboard Overview (`10` bookings, `₹1,74,500.00` value, `₹79,000.00` net, `₹97,500.00` outstanding) and Today's operations (`Scheduled today: 0`, `Overdue: 1`, `Pending confirmations: 2`, `Assignment conflicts: 2`) matched exact records; `0` leaks of `PRIVATE_OPS_SECRET`, `PRIVATE_ESTIMATE_REASON`, driver mobile, licence, or supplier costs across Calendar, Follow-ups, Dashboard, and Branded Preview. |
| Responsive, accessibility & reset (`360`–`1440px`) | **PASS** | `0` page-level horizontal overflow across `360/390/768/1024/1366/1440px` on `Calendar`, `Follow-ups`, and `Dashboard`; `38px` desktop / `44px` mobile `<select>` controls with single chevron; `>= 44px` touch targets on all non-grid controls; visible keyboard focus rings; `0` console/network errors; `Settings -> Reset sample data` restored 3 seed bookings while preserving all catalogues. |

---

## 3. Prioritized Defect Inventory (Minor P3 Only)

| ID | Severity | Area | Observation & Recommended Improvement | Agent |
|---|---|---|---|---|
| **MDH-QA-01FB4-01** | **P3** | `Follow-ups` Filter Controls | `Follow-ups` filters staff/consultant via `Search bookings`, whereas `Calendar` provides a dedicated `Staff / consultant` dropdown. Adding an explicit `Staff / consultant` dropdown on `Follow-ups` is a minor convenience improvement. | Codex |
| **MDH-QA-01FB4-02** | **P3** | Mobile Month/Week Grid Cells | At `360px` (`38.5×72.8px`) and `390px` (`42.8×59.2px`), 7-column Month/Week day-cell buttons are slightly narrower than `44px` horizontally due to 7-column layout (`Agenda` and `Day` views and all other mobile controls are `>= 44×44px`). | Codex |

*(No P0, P1, or P2 defects found. Shared multi-user locking, background reminder delivery, Google Calendar sync, and approval roles remain `FEATURE_GAP`s per `ROADMAP.md`.)*

---

## 4. Screenshots, Source Integrity & Readiness

- **Screenshots (`reports/evidence/antigravity/phase01fb4/`):**
  - `calendar-month-1440.png`
  - `calendar-agenda-1440.png`
  - `followups-1440.png`
  - `dashboard-overview-1440.png`
  - `dashboard-operations-1440.png`
  - `calendar-768.png`
  - `calendar-agenda-360.png`
  - `followups-360.png`
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero application files modified during this audit.
- **Recommended Next Agent:** **Codex**, High reasoning effort (for Phase 01F-C / next approved milestone).
- **Readiness:** **Approved (`MDH_PHASE01FB4_QA_APPROVED`)** for local Git commit and Phase 01F-C upon owner approval.
