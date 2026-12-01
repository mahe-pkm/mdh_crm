# Phase 01G consolidated frontend correction report

27 November 2026 · Munnar Dreams Holidays CRM

**MDH_PHASE01G_CORRECTIONS_READY**

Reviewed all eight master-audit documents and all 16 findings. Local changes are unstaged and uncommitted on baseline `e87cd0e89ec94e0684ab36cdf7f97e28765e6c26`. The pre-change snapshot is `reports/evidence/codex/phase01g/before-correction.zip` (SHA-256 `3adbab0b6430f5ba255ab4d2a3baa1bbe7479257d7fa73c82674e9e7924512fe`). The defect matrix records root causes, source files, verification and dispositions.

## Outcome and evidence

- Booking editor uses sticky navigation and actions. Service applicability, validation, review, save, draft and cancel are still handled by the existing editor. Narrow calendar grids scroll locally while keeping full-size touch targets, with a same-period Agenda option.
- Customer documents keep the original logo and artwork. The pinned source uses cyan and lime in the artwork. Forest green from the CRM brand guide now provides the supporting heading and divider colour. Screens and print show readable dates, a neutral greeting and a demo label. Customer status gates, financial data and private-field exclusions passed regression.
- Sightseeing catalogue text for `mun-mat-5` matches `mun-mat-9` in the original pinned archive. The staff view flags review and withholds the description. Current customer documents omit original catalogue descriptions. The editor and source keep all 71 IDs and original text fields. Editorial replacement awaits the owner.
- Templates use price and payment labels that apply to all six categories. Quote wording leaves validity and availability unconfirmed. Driver-sharing restrictions remain enforced.

## Actual verification

- PASS 307 baseline assertions across all eight logic/math suites and eight additional Phase 01G assertions.
- PASS 171 served-site browser checks and cases after targeted reruns. Included all six categories, an all-17-view run at each of 320, 360, 390, 768, 1024, 1366 and 1440 px, booking/finance quota recovery, customer privacy, filters, history and allocation regressions. Measured calendar cells at 320 and 360 px. Verified editor focus and unsaved-change behaviour.
- PASS actual Chromium A4 output, including single receipt and a 12-day itinerary. Each page retained the demo label. Browser results include five document kinds, all eight starter templates and exact permission seed parity.
- PASS original archive CRC, 43 SHA-256 entries and byte comparison for all 44 archived files. Pinned itinerary ZIP CRC, all 71 source rows and four branding assets verified. Source files and assets remain byte-identical.
- Initial failures are retained in the browser logs. Historical tests initially expected lower-case status badges and an old activity heading. The licence fixture also exposed implicit clock use in the business-date formatter. Assertions now cover the new display labels and the formatter explicitly supplies its clock while keeping Asia/Kolkata. A focused view test initially assumed route names matched headings. Final reruns passed.
- NOT RUN separate-device LAN, physical printing, real message delivery, authentication or backend work.

Evidence is in `reports/evidence/codex/phase01g/`. `before/` contains independent audit screenshots. `after/` contains new screenshots and run logs. Refer to `browser-results.json`, `itinerary-integrity.json`, `source-integrity.txt` and the logic suite logs. The screenshot pairs cover desktop/mobile booking editor and calendar. A4, report table and branded itinerary captures are included.

## Owner decisions and checkpoint

Owner editorial approval, driver sharing authority, official branding/contact details, tax and quote terms, finance policies, permissions and issuance remain pending. These are decisions or deferred PHP/MySQL scope. LAN remains deferred. The localhost preview remains available. Agent Relay ownership is NONE. Stop for independent revalidation approval. Phase 02 remains outside this work.
