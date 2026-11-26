# System architecture

## 1. Selected stack

| Layer | Choice |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript |
| UI components | Bootstrap 5 optional; keep pages responsive and accessible |
| Backend | PHP 8.2+ |
| Application style | Lightweight MVC with controllers, services, repositories and middleware |
| Database | MySQL 8.0+ |
| Data access | PDO, prepared statements, transactions |
| Email | PHPMailer via SMTP |
| PDF | Dompdf |
| Charts | Chart.js |
| Icons | Lucide icons |
| Testing | PHPUnit and browser/manual smoke tests |
| Web server | Apache or Nginx; document root must be `public/` |

Do not introduce React, a front-end build pipeline or a large framework unless a documented technical reason exists and the project owner approves the change.

## 2. Request flow

Browser page → PHP route/controller → authentication and permission middleware → application service → repository/PDO → MySQL. JSON APIs return consistent JSON responses. Server-rendered PHP pages may be used for initial page shell and forms; JavaScript fetches API endpoints for dynamic actions.

Browser code must never contain database credentials or connect directly to MySQL.

## 3. Suggested repository layout

```text
mdh-booking-system/
├── AGENTS.md
├── README.md
├── composer.json
├── .env.example
├── public/                    # only web-accessible directory
│   ├── index.php
│   ├── .htaccess              # if Apache
│   └── assets/
│       ├── css/
│       ├── js/
│       └── vendor/
├── app/
│   ├── Controllers/
│   ├── Middleware/
│   ├── Services/
│   ├── Repositories/
│   ├── Validators/
│   ├── Policies/
│   ├── Mail/
│   ├── Pdf/
│   └── Support/
├── views/
│   ├── layouts/
│   ├── auth/
│   ├── dashboard/
│   ├── bookings/
│   ├── customers/
│   ├── calendar/
│   ├── fleet/
│   ├── hotels/
│   └── reports/
├── routes/
│   ├── web.php
│   └── api.php
├── database/
│   ├── migrations/
│   ├── seeds/
│   └── backups/               # normally outside web root and not committed
├── storage/                   # private uploads, generated PDFs, logs
│   ├── documents/
│   ├── exports/
│   ├── logs/
│   └── cache/
├── bin/
│   ├── migrate.php
│   ├── create-admin.php
│   └── process-reminders.php
├── tests/
│   ├── Unit/
│   ├── Feature/
│   └── fixtures/
└── docs/
```

## 4. Backend responsibilities

- Controllers: HTTP request/response only; no complex business math.
- Services: booking lifecycle, pricing, payment posting/refunds, sequence generation, calendar generation, reminder processing, communications and PDF composition.
- Repositories: PDO queries and persistence only.
- Validators: input validation and normalization.
- Policies: role/permission decisions.
- Middleware: session auth, CSRF, permissions, rate limit and request logging.

## 5. Data integrity

Use foreign keys, unique constraints, indexes, transactions and database-backed booking sequences. Use `DECIMAL(12,2)` for amounts. Keep created/updated timestamps. Use audit history for important actions. Avoid destructive updates and hard deletes.

## 6. Calendar and worker process

The built-in calendar stores event records in MySQL. Reminders are due-time records processed by a PHP CLI command. Hosting must run the command via cron every minute (or an agreed safe interval). The dashboard should show due/overdue reminders even if cron is temporarily unavailable, and the system must expose failed/pending worker state.

## 7. Messaging

- WhatsApp: create a URL-encoded Click-to-Chat link (`wa.me`) and open it from a user action. Do not send from the server in Phase 1.
- Email: PHPMailer with SMTP configuration from environment variables. Use safe plain-text body and escaped HTML alternative if HTML email is needed.
- Templates are stored in MySQL and seeded from `artifacts/message-templates.json`.

## 8. Observability

Log exceptions with correlation/request IDs; redact credentials and unnecessary personal data. Provide an admin health page for database status, storage writable status, cron heartbeat, SMTP configuration status (without revealing secrets), and recent failed jobs.

## 9. Performance

Paginate booking/customer lists. Index booking number, customer phone, email, travel dates, status, assigned consultant and reminder due time. Avoid N+1 queries. Use a modest server-side dashboard query strategy and cache only derived data when needed.
