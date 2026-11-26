# Built-in calendar and reminder engine

## 1. Product decision

Build an internal MDH calendar in MySQL. **Do not integrate Google Calendar API in the initial release.** External calendar synchronization may be proposed later, but is not part of this approved scope.

## 2. Calendar views

- Month
- Week
- Day
- Agenda / chronological list

Provide filters for event type, assigned staff, booking type and booking status. Selecting an event opens its linked booking or follow-up.

## 3. Initial event categories

- Customer pickup / drop
- Hotel check-in
- Hotel check-out
- Tour / sightseeing / activity
- Driver assignment / driver reporting
- Payment due
- Customer inquiry follow-up
- Staff task / internal reminder
- Custom event

Event category names and default colors should be editable lookup/settings values.

## 4. Automatic event generation

When relevant booking data is saved or changed, create or update linked calendar events:
- Pickup and drop from travel details
- Hotel check-in and check-out from hotel allocations
- Activity time from booking activity records
- Follow-up from follow-up task
- Payment due from an explicitly entered due date (do not infer a due date automatically)
- Driver reporting based on assignment details

Use a stable link between source record and calendar event to avoid duplicates. Updating a booking should update its linked events rather than create duplicate events. Cancellation should soft-cancel linked future events and retain history.

## 5. Reminder options

Initial configurable offsets:
- At event time
- 15 minutes before
- 1 hour before
- 3 hours before
- 1 day before
- 3 days before
- Custom date/time

Allow multiple reminders for one event. A reminder targets one or more MDH staff users or a role. Customer-facing reminders are a separate communication workflow and must not be confused with in-app staff reminders.

## 6. Delivery channels in Phase 1

- In-app notification center and dashboard reminder list.
- Optional browser notification after the user has granted browser permission; do not assume permission.
- Email to staff may be added where SMTP is configured and the owner enables it.
- WhatsApp reminders create a ready-to-open staff action; do not automatically send through WhatsApp Click-to-Chat.

## 7. Worker and scheduling

Implement `php bin/process-reminders.php` as a CLI worker. A server cron should run it every minute (or a documented interval). The worker:
1. Finds due pending reminders in a transaction.
2. Marks them as processing with a lock/lease to avoid double dispatch.
3. Creates in-app notification rows for the target staff.
4. Creates email jobs only if enabled and consent/configuration permits.
5. Marks success or failed with attempt count and error summary.
6. Retries transient failures with bounded backoff.
7. Does not retry permanent failures indefinitely.

Provide a worker heartbeat timestamp and show stale worker status to admins. If cron is not configured, the UI must not pretend scheduled reminders are being delivered.

## 8. Calendar conflict and usability rules

- Vehicle/driver schedule conflicts are checked in assignment workflow; calendar visualization alone is not the conflict guard.
- Users can reschedule events only if they have permission.
- Rescheduling a booking-derived event should prompt whether to update the underlying booking field or only the calendar event; prefer updating the source data to keep consistency.
- Keep event start/end timestamps in Asia/Kolkata display and store database timestamps consistently (recommended UTC storage with explicit conversion).
- Overdue reminders remain visible until completed, snoozed or cancelled.
