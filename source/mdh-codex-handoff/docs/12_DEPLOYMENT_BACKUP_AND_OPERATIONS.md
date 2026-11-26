# Deployment, backup and operations

## 1. Hosting baseline

- Linux VPS or reliable PHP hosting with PHP 8.2+, required PHP extensions, MySQL 8.0+, Composer and HTTPS.
- Apache or Nginx configured with document root pointing only to `public/`.
- PHP extensions typically needed: PDO MySQL, mbstring, openssl, fileinfo, json, intl (recommended), gd (if image/PDF requirements need it), curl (if needed by SMTP or other service adapters).
- Persistent private `storage/` directory outside web root with restricted permissions.

Do not publish `app/`, `.env`, database backups, logs, private documents or Composer vendor metadata through the web server.

## 2. Environment configuration

See `examples/.env.example`. Configure:
- App environment and base URL
- Database host, port, database, username and password
- Session secret / application key
- SMTP host, port, encryption, user, password, from name/address
- Storage path
- Timezone and currency
- Reminder worker settings

Do not put secrets in Git or screenshots.

## 3. Deployment steps

1. Provision server, database and DNS.
2. Enable HTTPS and redirect HTTP to HTTPS.
3. Upload application source outside the web root; point web root to `public/`.
4. Run `composer install --no-dev --optimize-autoloader`.
5. Create a least-privilege MySQL database user.
6. Configure `.env` with production secrets.
7. Run versioned migrations and reference seeds.
8. Run the secure CLI command to create the first administrator (interactive password input; no hard-coded password).
9. Set permissions for private storage and logs.
10. Configure cron for `php bin/process-reminders.php` and verify worker heartbeat.
11. Configure SMTP and send test email.
12. Run smoke tests and restore test before go-live.

## 4. Cron / reminder worker

Example only; adjust absolute paths and PHP binary for hosting:

```cron
* * * * * cd /var/www/mdh-booking-system && /usr/bin/php bin/process-reminders.php >> storage/logs/reminder-worker.log 2>&1
```

The worker must use locking/leases and idempotency to avoid duplicate notifications. Rotate logs. Do not run CLI worker as root.

## 5. Backup policy

Recommended initial policy for owner approval:
- Automated daily encrypted MySQL dump.
- At least one additional off-site backup location.
- Backup private documents and generated PDFs on a defined schedule.
- Keep a short daily retention window and longer weekly/monthly restore points as agreed.
- Monitor backup job result.
- Perform a monthly restore drill into a non-production environment.

A backup that has never been restored is not verified.

## 6. Monitoring and operations

Monitor:
- HTTP errors and application exceptions
- Database availability and free disk
- Storage capacity and permissions
- Reminder worker heartbeat and failed jobs
- SMTP send failures
- Backup freshness and failures
- Authentication failures

Provide an admin health screen without exposing secrets.

## 7. Migration go-live strategy

- Preserve the original Google Sheet as read-only backup after cutover.
- Run a dry-run import to a staging database.
- Reconcile row counts, booking IDs, totals, advance and balance for sample/all rows.
- Resolve duplicate IDs and malformed dates/phones before live import.
- Freeze sheet edits for the final cutover window.
- Take a dated source export and database backup before import.
- Import, reconcile, sign off, then move staff to the new app.
- Do not delete the old Sheet until the business owner has accepted the new system and retention policy.
