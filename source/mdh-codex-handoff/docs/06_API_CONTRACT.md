# API contract

## 1. General conventions

- Base path: `/api/v1`.
- Request/response: JSON using UTF-8.
- Authentication: secure PHP session cookie; CSRF token required for state-changing browser requests.
- API responses use a stable envelope.

Success:
```json
{
  "data": {"id": 123},
  "meta": {"request_id": "..."}
}
```

Error:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "fields": {"customer.mobile": "Mobile number is required."}
  },
  "meta": {"request_id": "..."}
}
```

Use HTTP status codes correctly: 200/201 success, 204 no content, 400 malformed request, 401 unauthenticated, 403 unauthorized, 404 missing, 409 conflict, 422 validation error, 429 rate limited, 500 generic server error.

## 2. Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login` | Authenticate staff |
| POST | `/auth/logout` | Destroy session |
| GET | `/auth/me` | Current user and permissions |
| POST | `/auth/change-password` | Change own password |

Do not expose password hashes or session identifiers in responses.

## 3. Dashboard and reference data

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/summary` | KPI totals and upcoming operational alerts |
| GET | `/dashboard/charts` | Time-series and category summaries |
| GET | `/lookups` | Active lookup options by group |
| GET/POST/PATCH | `/users` | Staff administration (admin permission) |
| GET/POST/PATCH | `/customers` | Customer search and management |

Lists must support page, per_page, sort and validated filters. Do not allow arbitrary SQL column names in sort parameters.

## 4. Bookings

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/bookings` | Paginated booking register and search |
| POST | `/bookings` | Create booking/draft; server assigns booking code |
| GET | `/bookings/{id}` | Booking detail with related records |
| PATCH | `/bookings/{id}` | Update permitted booking header and fields |
| POST | `/bookings/{id}/status` | Transition status with reason where required |
| POST | `/bookings/{id}/charges` | Add charge line |
| PATCH/DELETE | `/bookings/{id}/charges/{chargeId}` | Edit/remove draft charge; finalized billing actions must be audited |
| POST | `/bookings/{id}/payments` | Record receipt or refund |
| GET | `/bookings/{id}/payments` | Payment ledger |
| POST | `/bookings/{id}/expenses` | Record internal expense |
| GET | `/bookings/{id}/timeline` | Unified activity timeline |

A create/update request may include related child records, but the backend must validate the whole request and persist it in a transaction.

## 5. Operational modules

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST/PATCH | `/vehicles` | Fleet catalogue |
| GET/POST/PATCH | `/drivers` | Driver catalogue |
| POST | `/bookings/{id}/vehicle-assignments` | Assign vehicle/driver with conflict check |
| GET/POST/PATCH | `/hotels` | Hotel/property catalogue |
| POST | `/bookings/{id}/hotel-allocations` | Add hotel stay |
| GET/POST/PATCH | `/packages` | Package catalogue |
| GET/POST/PATCH | `/activities` | Activity catalogue |
| PUT | `/bookings/{id}/itinerary` | Replace/reorder itinerary using stable IDs and validation |

## 6. Calendar and follow-ups

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/calendar/events?from=&to=` | Calendar event range |
| POST | `/calendar/events` | Create custom event |
| PATCH | `/calendar/events/{id}` | Update/reschedule event |
| DELETE | `/calendar/events/{id}` | Cancel event (soft cancel) |
| GET | `/calendar/reminders` | Current user's upcoming/due reminders |
| POST | `/calendar/reminders/{id}/complete` | Mark reminder complete |
| POST | `/calendar/reminders/{id}/snooze` | Snooze reminder |
| GET/POST/PATCH | `/follow-ups` | Follow-up task management |

## 7. Communication

| Method | Endpoint | Purpose |
|---|---|---|
| GET/POST/PATCH | `/message-templates` | Manage approved internal templates |
| POST | `/communications/whatsapp-link` | Return a URL-encoded WhatsApp Click-to-Chat URL; log as prepared/opened only when user opens it |
| POST | `/communications/email-preview` | Render preview using booking/customer data |
| POST | `/communications/email-send` | Send email via SMTP after permission and confirmation |
| GET | `/bookings/{id}/communications` | Communication history |

WhatsApp link creation does not send the message. Email send must record a success or failure outcome and never store SMTP credentials in log data.

## 8. Documents and reports

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/bookings/{id}/documents/quotation` | Generate quotation PDF |
| POST | `/bookings/{id}/documents/confirmation` | Generate booking confirmation PDF |
| POST | `/bookings/{id}/documents/itinerary` | Generate customer itinerary PDF |
| POST | `/bookings/{id}/payments/{paymentId}/receipt` | Generate payment receipt |
| POST | `/bookings/{id}/documents/driver-sheet` | Generate internal driver trip sheet |
| GET | `/reports/bookings` | Booking register report |
| GET | `/reports/collections` | Payment collections |
| GET | `/reports/outstanding` | Outstanding balance |
| GET | `/reports/profitability` | Revenue less recorded expenses |

## 9. Concurrency and idempotency

- Create booking endpoints must be safe against duplicate form submissions. Support an idempotency key or equivalent double-submit protection.
- Booking code generation is transactional and locked by year.
- Payment creation should accept a client-generated request ID or idempotency token to prevent duplicate posting on retry.
- Assignment endpoints must check resource conflicts within a transaction. The system must clearly report conflicts rather than silently accepting them.

## 10. OpenAPI artifact

`artifacts/openapi.yaml` provides a starter OpenAPI 3.1 contract for core routes. Extend it as new endpoints are implemented. Keep the written API contract and OpenAPI file in sync.
