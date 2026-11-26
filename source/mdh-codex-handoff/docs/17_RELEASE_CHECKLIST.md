# Pre-production release checklist

## Product owner sign-off
- [ ] All six booking types tested with real-world staff scenarios.
- [ ] Booking form fields and required/optional rules approved.
- [ ] Package and itemized pricing calculations reconciled with owner examples.
- [ ] Refund and overpayment behavior approved by accounts owner.
- [ ] Default staff role permissions approved.
- [ ] Customer message templates and sender details approved.
- [ ] Calendar reminder timing and recipients approved.
- [ ] Company logo, business contact details and review URLs configured.
- [ ] Tax/GST treatment verified and configured only where applicable.

## Technical checks
- [ ] HTTPS enabled; HTTP redirects to HTTPS.
- [ ] Web root points only to `public/`.
- [ ] `.env` is outside source control and not web-accessible.
- [ ] Admin password set through secure CLI and MFA considered where feasible.
- [ ] Migrations complete and schema version tracked.
- [ ] PHPUnit and feature tests pass.
- [ ] Role/permission tests pass for every default role.
- [ ] CSRF, XSS, SQL injection and upload checks completed.
- [ ] SMTP test succeeds and failure state is visible.
- [ ] WhatsApp Click-to-Chat behavior is accurately labelled.
- [ ] Reminder worker cron is active and heartbeat is recent.
- [ ] Duplicate reminder/payment submission tests pass.
- [ ] Vehicle/driver conflict detection tested.
- [ ] Database backup and document backup created.
- [ ] Backup restored successfully to a non-production environment.
- [ ] Logs rotate and do not expose secrets or excessive personal data.

## Cutover checks
- [ ] Source Google Sheet exported and locked as a dated backup.
- [ ] Dry-run import completed.
- [ ] Booking count and IDs reconciled.
- [ ] Total/advance/balance differences reviewed.
- [ ] Invalid or ambiguous source rows resolved or excluded with an exception report.
- [ ] Staff trained and access assigned.
- [ ] Owner signs off before old workflow is retired.
