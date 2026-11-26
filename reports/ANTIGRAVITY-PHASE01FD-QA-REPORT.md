# MDH CRM — Phase 01F-D Independent QA Report

**Final Status:** `MDH_PHASE01FD_QA_APPROVED`  
**Audit Date:** 27 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Preview:** `http://127.0.0.1:8180/prototype/`

---

## 1. Executive Summary

An independent, read-only QA audit of Phase 01F-D (**Document Centre**, **A4 Print Previews**, **Communication Centre**, and **Administration / Role Matrix**) was conducted against `http://127.0.0.1:8180/prototype/` in an isolated browser context using synthetic data only, alongside independent execution of `node tests/phase01fd_logic.test.cjs` (`47/47 PASS`) and inspection of the A4 print rasterizations.

**Overall Result:** **PASS** across all document-eligibility, privacy, print, communication-draft, permission-matrix, regression, accessibility, and responsive (`360px`–`1440px`) requirements (`0` P0/P1/P2/P3 defects, `0` console errors, `0` failed network requests).

---

## 2. Actual Independent Test Results

| Area | Status | Evidence & Notes |
|---|---|---|
| Document & communication logic suite (`node tests/phase01fd_logic.test.cjs`) | **PASS (47/47)** | All 47 assertions passed (legacy opening excluded from receipts, individual receipt selection, quotation escaping/redaction, confirmation/driver gates, placeholder/recipient/status gates, SQL permission parity, read-only projection). |
| Document Centre (5 types & eligibility) | **PASS (5/5)** | `Travel itinerary`, `Quotation`, `Booking confirmation`, `Individual dated payment receipt`, and `Internal driver trip sheet` verified; `Draft`/`Cancelled`/`Lost` gated; confirmation status gate & confirmed active cab leg gate enforced; `DEMO-001` undated opening excluded from receipts while `DEMO-004` dated `₹20,000.00` UPI receipt rendered; `<b>Test</b>` HTML-escaped; `Escape` closed preview & restored focus to `Generate preview`. |
| Document privacy & A4 print verification | **PASS** | Customer-facing documents showed `"DEMO PREVIEW · NOT ISSUED · No official document number"` and had `0` leaks of supplier cost (`9876`), driver mobile (`9000000901`), internal note (`PRIVATE_DOC_SECRET`), private receipt ref (`PRIV-REF-99`), unapproved banking details, or GST/cancellation terms. `Internal driver trip sheet` clearly labeled internal. A4 print rasterizations (`print-receipt-1.png`, `print-itinerary-1.png`, `print-itinerary-4.png`) verified clean pagination, intact 12-day blocks, MDH logo, demo header on every page, and zero nav/UI chrome. |
| Communication Centre (`Message Templates`) | **PASS (8/8)** | All 8 starter templates verified; booking/template selection, editable recipient/subject/body, session template editing, and activation/deactivation verified; confirmation status, explicit due-date, completed review-request, driver-contact-sharing, unknown/malformed/unresolved placeholder, and missing-country-code (`no guessed country code`) gates verified; `0` external send links or fabricated history. |
| Administration (`Staff & Permissions` & `Settings`) | **PASS** | `6` roles (`Administrator`, `Manager`, `Consultant`, `Accounts`, `Operations`, `Read Only`) and `33` permissions displayed with explicit reference-only notice and `0` password/auth controls; `Settings` organization draft fields verified session-only (cleared on reload). |
| Responsive, accessibility & regressions (`360`–`1440px`) | **PASS** | `0` horizontal overflow across `360/390/768/1024/1366/1440px` on Document preview, `Message Templates`, `Staff & Permissions`, and `Settings`; `38px` desktop / `44px` mobile `<select>` controls with single chevron; `0` mobile/tablet touch targets `< 44px`; `0` console/network errors; previews/drafts left `DEMO-004` finances (`₹65,000.00` / `₹20,000.00` / `₹45,000.00`), supplier estimates (`₹19,752.00`), and `Follow-ups` untouched; `Settings -> Reset sample data` restored `DEMO-001`–`DEMO-003` while preserving all catalogues. |

---

## 3. Defects & Remaining Feature Gaps

- **Confirmed Defects (P0–P3):** **None (`0`)**.
- **Deferred / Open Owner Decisions (`FEATURE_GAP`):** Official document numbering, server-side PDF generation, durable template/settings persistence, WhatsApp/SMTP delivery & consent, staff authentication, and enforceable RBAC remain deferred to Phase 02+ backend milestones per `ROADMAP.md`.

---

## 4. Screenshots, Source Integrity & Readiness

- **Screenshots (`reports/evidence/antigravity/phase01fd/`):**
  - `doc-preview-1440.png`
  - `comm-centre-1440.png`
  - `role-matrix-1440.png`
  - `doc-preview-768.png`
  - `doc-preview-360.png`
  - `role-matrix-360.png`
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero application files modified during this audit.
- **Recommended Next Agent:** **Codex**, High reasoning effort (for Phase 01G / Phase 02 upon owner approval).
- **Readiness:** **Approved (`MDH_PHASE01FD_QA_APPROVED`)** for local Git commit and next milestone upon owner approval.
