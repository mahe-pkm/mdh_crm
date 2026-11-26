# WhatsApp and email communication module

## 1. Goal

Provide staff with personalized customer messages generated from booking/customer data, with an auditable history.

## 2. WhatsApp Phase 1 — Click-to-Chat

- Select a message template from the booking or customer profile.
- Merge approved tokens such as customer name, booking ID, dates, pickup/drop, passenger count, vehicle/driver, total, received and balance.
- Show an editable preview before opening WhatsApp.
- Normalize the destination phone number. Do not invent a country code when it is absent or ambiguous.
- Build an encoded `https://wa.me/{number}?text={urlencoded_message}` URL.
- Open only in response to the user's button click.
- Save communication log status as `prepared` or `opened` only when that action is known. The system cannot verify message delivery or read receipts in Click-to-Chat mode.
- The staff member reviews and presses Send inside WhatsApp.

Do not scrape WhatsApp Web, automate browser clicks, send unofficial API traffic or claim this is WhatsApp Business API integration.

## 3. Email Phase 1 — SMTP

- Save SMTP host/port/encryption/username/password/from address in environment or secure server configuration, not in the database as plain text.
- Use PHPMailer.
- Resolve customer email from the customer profile, but allow staff to edit recipient after permission/confirmation.
- Build subject and body from selected template and booking data.
- Always show a preview and allow staff editing before sending by default.
- Send on explicit staff action; record recipient, subject, template snapshot, timestamp, sending user and result.
- Store provider error summary without credentials or unnecessary personal data.
- Do not log as sent when SMTP fails.

## 4. Template management

Allow admin/manager to create, edit, activate/deactivate and categorize templates. Store channel, category, internal display name, subject (email), body, supported variables, language and active flag. Provide a variable helper/preview. Reject unknown placeholders or display them clearly in preview rather than silently deleting them.

## 5. Starter WhatsApp templates

### Booking confirmation

```text
Dear {{customer_name}} 😊

Greetings from Munnar Dreams Holidays!

Your booking has been confirmed.

Booking ID: {{booking_code}}
Travel Date: {{pickup_date}}
Pickup: {{pickup_location}}
Drop: {{drop_location}}
Guests: {{adults}} Adults + {{children}} Kids

Total Package: ₹{{total_amount}}
Advance Paid: ₹{{net_paid}}
Balance: ₹{{balance_amount}}

We look forward to making your Kerala trip memorable.

Regards,
Munnar Dreams Holidays
{{company_phone}}
```

### Payment received

```text
Dear {{customer_name}} 😊

We have received your payment for booking {{booking_code}}.

Amount received: ₹{{payment_amount}}
Payment date: {{payment_date}}
Payment method: {{payment_method}}
Total booking amount: ₹{{total_amount}}
Balance amount: ₹{{balance_amount}}

Thank you!
Munnar Dreams Holidays
```

### Balance reminder

```text
Dear {{customer_name}} 😊

A friendly reminder regarding your upcoming trip.

Booking ID: {{booking_code}}
Travel date: {{pickup_date}}
Total amount: ₹{{total_amount}}
Amount paid: ₹{{net_paid}}
Balance due: ₹{{balance_amount}}

Kindly arrange the balance payment as per your booking schedule.
Please contact us if you need any assistance.

Munnar Dreams Holidays
```

### Pickup reminder

```text
Dear {{customer_name}} 😊

Your Munnar Dreams Holidays trip is approaching!

Booking ID: {{booking_code}}
Pickup date: {{pickup_date}}
Pickup time: {{pickup_time}}
Pickup location: {{pickup_location}}
Destination: {{drop_location}}
Vehicle: {{vehicle_name}}
Passengers: {{passenger_count}}

Please keep your phone reachable around the pickup time.
Have a wonderful trip! 🌿

Munnar Dreams Holidays
```

### Driver details

```text
Dear {{customer_name}} 😊

Your vehicle and driver have been assigned.

Driver: {{driver_name}}
Driver contact: {{driver_phone}}
Vehicle: {{vehicle_name}}
Vehicle number: {{vehicle_number}}
Pickup date/time: {{pickup_datetime}}
Pickup location: {{pickup_location}}

Have a safe and comfortable journey!
Munnar Dreams Holidays
```

### Thank you / review request

```text
Dear {{customer_name}} 😊

Thank you for travelling with Munnar Dreams Holidays!
We hope you had a memorable experience exploring Kerala. 🌿

Your feedback means a lot to us. We would be grateful if you could share your experience here:
{{review_url}}

Warm regards,
Munnar Dreams Holidays
```

## 6. Communication history statuses

Suggested statuses:
- `drafted`
- `prepared`
- `opened`
- `sent`
- `failed`
- `cancelled`

Channel-specific semantics:
- WhatsApp Click-to-Chat may reach `prepared`/`opened`; do not set `sent`/`delivered` based only on opening WhatsApp.
- SMTP email reaches `sent` only after SMTP server accepts the message; it does not prove the recipient read it.

## 7. Consent and timing

Track customer communication preferences and opt-out where appropriate. Configure reminders by type. Do not send unsolicited marketing messages. Transactional messages should be relevant to an active booking and sent under the business's lawful communication policy. Keep a staff preview/approval option for automatic emails.
