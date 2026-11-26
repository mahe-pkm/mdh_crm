# Security and privacy requirements

## 1. Authentication

- Store passwords using PHP `password_hash()` with a modern algorithm (Argon2id where supported; otherwise bcrypt with appropriate cost).
- Use secure, HTTP-only, SameSite session cookies; enable Secure on HTTPS.
- Regenerate session ID after login and privilege changes.
- Implement login throttling / temporary lockout and generic error responses.
- Provide secure password reset only if email service is configured; use one-time expiring tokens.
- Provide logout that invalidates the server session.

## 2. Authorization

- Role-based permissions are enforced on every backend route and service action.
- Default roles: Administrator, Manager, Consultant, Accounts, Operations, Read-only.
- Protect internal supplier costs, margin, staff-only notes, refunds, exports and staff administration with explicit permissions.
- Never rely on hidden buttons for access control.

## 3. Input and output safety

- Use PDO prepared statements for all SQL values.
- Validate type, range, length and allowed lookup values server-side.
- Escape output in HTML contexts.
- Use CSRF tokens for state-changing requests.
- Prevent mass assignment: allowlist editable fields per endpoint/role.
- Validate uploaded file extension, MIME, size and content; generate random storage names; store private files outside `public/`.
- Avoid unsafe `unserialize`, shell execution, dynamic SQL identifiers and arbitrary file paths.

## 4. Data protection

- Collect only information needed to provide travel services.
- Use TLS/HTTPS in deployment.
- Store `.env` and SMTP credentials outside source control.
- Restrict database user privileges to the app schema.
- Redact phone/email/message content from routine logs where possible.
- Avoid real customer data in fixtures, screenshots, test output or support tickets.
- Define a retention and deletion policy with the business owner before production.

## 5. Financial integrity

- Use decimal columns and server-side calculation.
- Record all receipts and refunds as append-only ledger entries; corrections use reversals/new entries.
- Audit amount changes, discounts, refunds and expense edits.
- Require appropriate permission for refund entry, discount approval and supplier cost visibility.

## 6. Audit logs

Record user ID, action, entity type/ID, timestamp, request ID and minimal before/after changes for critical operations. Do not record passwords, tokens, SMTP secrets or full payment card data. Audit: booking create/update/status, customer changes, charges, payment/refund, expense, fleet assignment override, hotel status, calendar reschedule, communication send, user/permission updates and exports.

## 7. Backups

- Encrypted off-site database backups.
- Protected document storage backup.
- Regular restore test, not just backup creation.
- Backup credentials stored outside app source.
- Define RPO/RTO with owner before live production.

## 8. Security review before launch

- HTTPS and secure headers
- CSRF and XSS checks
- SQL injection checks
- Session hardening and logout test
- Permission matrix tests
- File upload security tests
- Rate limits / brute-force test
- Secret scan and `.env` exclusion
- Backup restore test
- Cron worker privilege and duplicate-job test
