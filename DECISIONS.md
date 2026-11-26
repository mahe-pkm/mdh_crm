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
