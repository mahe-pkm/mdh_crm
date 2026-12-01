# Decisions

- Preserve the original archive bytes under source/. Edit the separate prototype/ working copy.
- Use Compose project mdh-crm and loopback 8180; other projects occupy 8080 and 8081. Adminer is optional and omitted. The database instances have separate credentials, networks and named volumes.
- Omit the supplied SQL's database-routing preamble in memory with exact matching, identity validation and fail-closed guards. The original SQL remains unchanged. Complete the application migration runner in Phase 02.
- The handoff explicitly approves Asia/Kolkata and INR. Use integer paise for demo due/credit. Upcoming Departures counts dated trips outside draft, cancelled and lost; outstanding totals sum positive dues per booking, excluding customer credits.
- Preserve Draft until a lifecycle status is selected. Category changes set default visible sections, and hidden values are retained and available through service checkboxes.
- Preserve unreadable browser data until an explicit reset. Failed writes keep the editor open. CSV exports visible records in filtered views; Reports exports all synthetic bookings.
- Keep Bootstrap 5.3.3 local and Playwright separate from app dependencies. Use optional empty booking source on new records to avoid inferring WhatsApp.
- Use the original docs/15 for open business decisions on roles, tax, providers, and communication settings.
## Phase 01D

- Keep internal IDs stable. The demo reference read adapter preserves existing references, repairs conflicts, and persists the result on the next successful write. CSV retains its id column. Awaiting an owner-approved server sequence remains a Phase 04 concern.
- Resolve dates once from relevant active services without shifting ISO date strings. Custom uses its travel start if available, otherwise the earliest selected dated service. Only the recognized old hotel fixture receives a legacy fallback.
- Apply §15 confirmation rules to Confirmed, Advance paid, On trip and Completed. Drafts can remain incomplete. Cab confirmation uses a dedicated demo charge field, separate from the existing total and paid values. The editor stores pending itinerary explicitly.
- Status badges, select controls and contrast use shared styles. Accounts displays summaries for listed records using integer paise. Refund, reminder and ledger workflows remain future scope.

## Phase 01D closure

- Keep Antigravity's validated select CSS and the LAN HTTP ID compatibility fallback in the baseline. The workstation LAN bind remains local configuration. The handoff distinguishes frontend work from unresolved business policy and backend milestones.

## Phase 01E

- Keep mdh-demo-v1 and adapt scalar/v1 data to unified v2 collections when editing. Preserve booking and valid nested IDs. The first row mirrors legacy fields on save, with v2 arrays authoritative.
- Separate draft and earlier statuses from confirmation. An explicit reason may accompany out-of-range itinerary days or reversed travel dates/times in the local editor. No production approval behavior is inferred.
- Keep local pricing in paise. Exclude inactive, duplicate and included-in-package charges from the calculated preview. Do not fabricate payment history during migration.
- Use synthetic vehicle/driver fixtures. Customer linking is explicit. Follow-up and reminder details are local booking inputs only.

## Phase 01E closure

- A changed service clears its incompatible link, even if the new collection has the same raw ID. Preserve compatible links. A previously linked charge awaiting another service allocation is excluded until staff choose a valid replacement.
- Keep the independently QA-approved Phase 01E editor as the local checkpoint. The proposed Phase 01F scope requires owner approval. Tax, refund, supplier cost approval and other original policy decisions remain open.

## Phase 01F-A

- Label legacy phone suggestions without merging their profile contacts, histories or totals. Use explicit customer IDs and selected legacy anchors for linked profiles.
- Scope register filter and page restoration to in-app navigation. After edits, preserve the current register when the saved record still matches; otherwise show the unfiltered register.
- Record Asia/Kolkata date for new local records. Keep legacy unknown dates unknown and exclude them only when a date filter requires one.
- Keep read-only detail and export projections privacy-bounded. Backend permissions and financial policy remain open.

## Phase 01F-A closure

- Allocation cancellation filters active projections and inferred dates. It preserves nested rows and financial inputs. Explicit booking travel dates remain governed by category rules.
- A stored historical charge may remain linked to a cancelled allocation. Tax/GST, cancellation fees, refunds, discounts, supplier cost visibility and override authority await owner decisions.
- Phase 01F-B1 handoff uses synthetic preview data. Design future imports as confidential staged work with explicit rate activation, provenance and historical snapshots.

## Phase 01F-B1

- Synthetic catalogue versions require explicit activation. A named replacement can archive its same-dimension predecessor in one write after validation. Existing booking snapshots keep their historical versions.
- The estimate uses checkout-exclusive nightly lookup, integer paise, explicit guest counts and one optional supplement interval. Exclusive/unknown tax, occupancy/child policies beyond the current explicit inputs and ambiguous rates require a manual decision.
- Apply only the same reviewed estimate and preserve private cost history. A changed saved cost or stay requires a fresh estimate or recorded manual decision before confirmation. Existing manual and cancelled booking records remain compatible.
- Confidential import, approval, staff access, GST, discounts, refunds and cancellation policy remain pending. Use synthetic data in both unauthenticated previews.

## Phase 01F-B1 closure

- Settings clarifies that sample reset applies to bookings and preserves the separate hotel catalogue. Staged rates use new versions and archival to preserve history.
- Keep vehicle tariffs, kilometre and driver allowances, permits, conflict buffers and override roles open for owner approval. Any local transport candidate uses synthetic fixtures and preserves customer and supplier cost separation.

## Phase 01F-B2

- Local warnings use half-open assignment windows with no buffer, preserve cancelled history, and bind a reason to the observed warnings and assignment inputs. Approval roles, real buffers, tariff structures, privacy and concurrency remain owner/backend decisions.
- Private manual transport estimates use integer paise with a prior decision history. They neither calculate tariffs nor alter customer prices or paid amounts. Archived resources restore as inactive in the synthetic catalogue.

## Phase 01F-B2 closure and itinerary migration

Driver licence status uses the business date. Driver filtering reflects its operational states. Prior estimate history stays in the internal editor.

Use selective migration from [MDH_Itinerary](https://github.com/mahe-pkm/MDH_Itinerary) at `d0b5aa02bab8cb724009b66a48ee5e1fe81976e6`. Reuse the 71 owner-identified sightseeing records, migrate destination and direction selection into the CRM booking editor, adapt the branded customer itinerary, and develop reusable package and activity management. CRM remains authoritative for customers, bookings and finance. Keep HTML, Bootstrap, vanilla JavaScript, PHP and MySQL. React, Tailwind and Vite are outside the approved architecture. Exclude hardcoded banking data, tax percentages, cancellation policies and unverified claims.

## Phase 01F-B3 implementation

- Keep imported source descriptions unreviewed. Customer preview uses the saved stop names and authorized, escaped booking fields.
- Package templates explicitly copy days/stops into an empty itinerary and retain their source version. Prices, reservations, charges and payments remain governed by existing CRM workflows.
- Use the pinned branding locally with synthetic data. Verified attraction copy, commercial policies, asset publication, authenticated data and delivery require separate approval.

## Phase 01F-B3 closure

- Render saved booking terms and applicable historical package terms only. Suppress blank and duplicate lines, keep private fields separate, and never re-read catalogue terms for historical previews.
- Keep Escape scoped to the branded preview so navigation and other controls keep their own keyboard behaviour.
- Phase 01F-B4 should derive operational calendar views from booking and allocation data. Reminder deadlines, routing, escalation and authorization still require decisions.

## Phase 01F-B4 local operations calendar

- Derive operational events from saved booking and allocation records. Preserve booking, customer, allocation and package references. The calendar stores no second copy of events or financial transactions.
- Use Asia/Kolkata, a Monday-start display and half-open timed assignment boundaries. Keep missing dates unscheduled. Date-only tasks become overdue after the due date. Preserve the original due date when snoozing.
- Show an active payment due only when a positive balance has an explicit saved date. Show undated positive balances in Unscheduled and dated credits in History. Pending confirmation is a booking status view without an inferred deadline.
- Keep supplier amounts, estimate history and reasons, driver contacts and licence identifiers, and internal notes out of operational summaries and customer projections. Existing transport overlap checks and booking pricing remain authoritative. Leave delivery, staff authorization, shared persistence, escalation and commercial policy to separate decisions.

## Phase 01F-B4 closure

- Follow-ups uses existing task assignees and booking consultant references. A consultant can find tasks on their bookings. Unassigned requires both references to be absent. Pending confirmation uses booking consultant. These filters do not grant permissions or define routing.
- Preserve seven calendar columns and offer a current-period Agenda shortcut on very narrow layouts. The compact grid was verified at 360 and 390 px with 44px minimum day targets. Narrower layouts may use smaller cells with an agenda alternative.
- Finance handoff separates recorded paid from a future transaction ledger, estimates from actual costs and actual expenses from settlement. The owner must approve financial posting, reconciliation, permissions, tax and reporting policies.

## Phase 01F-C local finance

- Keep dated receipt, expense and settlement records in the synthetic booking store. Explicitly acknowledge legacy paid as an undated, unreconciled opening amount on first entry. The compatibility paid field is read-only after cutover and is derived from opening plus dated receipts. Transaction-period reporting excludes the opening amount.
- Require an explicit obligation before tracking settlement. Capture the estimate value separately when linking an expense. Preserve historical estimate snapshots and screen for over-settlement. Estimate, expense and settlement amounts stay separate from customer charges.
- Use booking-date current snapshots and transaction-date movements as different report bases. Show incomplete cost coverage and preserve signed paise. Keep refund, reversal, tax, approval, actual reconciliation and recognition policies open for owner decisions.

## Phase 01F-C closure

Keep document issue, communication delivery and permissions tied to an authenticated backend. Voucher and statement extensions and commercial terms await owner approval.

## Phase 01F-D

Use protected booking projections, local A4 demo printing, explicit session templates and a read-only source permission reference. Actual issue, delivery, access enforcement and commercial policy require owner approval and backend integration.

## Phase 01F-D closure

Separate frontend defects from approved scope limits, owner decisions and deferred authenticated backend work in master QA.

## Phase 01G

Keep the pinned sightseeing records and original artwork. Withhold the mismatched Mattupetty description until owner editorial approval. Driver variables remain unavailable without approved authority. Continue to treat official documents, communications and authentication as deferred.
