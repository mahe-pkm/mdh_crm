/* Original message-templates.json and reference SQL seed; review only. */
const MDHDocumentReference = {
  "templates": [
    {
      "key": "booking_confirmation_whatsapp",
      "name": "Booking Confirmation",
      "channel": "whatsapp",
      "category": "booking",
      "subject": null,
      "body": "Dear {{customer_name}} 😊\n\nGreetings from Munnar Dreams Holidays!\n\nYour booking has been confirmed.\n\nBooking ID: {{booking_code}}\nTravel Date: {{pickup_date}}\nPickup: {{pickup_location}}\nDrop: {{drop_location}}\nGuests: {{adults}} Adults + {{children}} Kids\n\nTotal Package: ₹{{total_amount}}\nAdvance Paid: ₹{{net_paid}}\nBalance: ₹{{balance_amount}}\n\nWe look forward to making your Kerala trip memorable.\n\nRegards,\nMunnar Dreams Holidays\n{{company_phone}}",
      "variables": [
        "customer_name",
        "booking_code",
        "pickup_date",
        "pickup_location",
        "drop_location",
        "adults",
        "children",
        "total_amount",
        "net_paid",
        "balance_amount",
        "company_phone"
      ]
    },
    {
      "key": "payment_received_whatsapp",
      "name": "Payment Received",
      "channel": "whatsapp",
      "category": "payment",
      "subject": null,
      "body": "Dear {{customer_name}} 😊\n\nWe have received your payment for booking {{booking_code}}.\n\nAmount received: ₹{{payment_amount}}\nPayment date: {{payment_date}}\nPayment method: {{payment_method}}\nTotal booking amount: ₹{{total_amount}}\nBalance amount: ₹{{balance_amount}}\n\nThank you!\nMunnar Dreams Holidays",
      "variables": [
        "customer_name",
        "booking_code",
        "payment_amount",
        "payment_date",
        "payment_method",
        "total_amount",
        "balance_amount"
      ]
    },
    {
      "key": "balance_reminder_whatsapp",
      "name": "Balance Payment Reminder",
      "channel": "whatsapp",
      "category": "payment",
      "subject": null,
      "body": "Dear {{customer_name}} 😊\n\nA friendly reminder regarding your upcoming trip.\n\nBooking ID: {{booking_code}}\nTravel date: {{pickup_date}}\nTotal amount: ₹{{total_amount}}\nAmount paid: ₹{{net_paid}}\nBalance due: ₹{{balance_amount}}\n\nKindly arrange the balance payment as per your booking schedule. Please contact us if you need any assistance.\n\nMunnar Dreams Holidays",
      "variables": [
        "customer_name",
        "booking_code",
        "pickup_date",
        "total_amount",
        "net_paid",
        "balance_amount"
      ]
    },
    {
      "key": "pickup_reminder_whatsapp",
      "name": "Pickup Reminder",
      "channel": "whatsapp",
      "category": "travel",
      "subject": null,
      "body": "Dear {{customer_name}} 😊\n\nYour Munnar Dreams Holidays trip is approaching!\n\nBooking ID: {{booking_code}}\nPickup date: {{pickup_date}}\nPickup time: {{pickup_time}}\nPickup location: {{pickup_location}}\nDestination: {{drop_location}}\nVehicle: {{vehicle_name}}\nPassengers: {{passenger_count}}\n\nPlease keep your phone reachable around the pickup time.\nHave a wonderful trip! 🌿\n\nMunnar Dreams Holidays",
      "variables": [
        "customer_name",
        "booking_code",
        "pickup_date",
        "pickup_time",
        "pickup_location",
        "drop_location",
        "vehicle_name",
        "passenger_count"
      ]
    },
    {
      "key": "driver_details_whatsapp",
      "name": "Driver Details",
      "channel": "whatsapp",
      "category": "travel",
      "subject": null,
      "body": "Dear {{customer_name}} 😊\n\nYour vehicle and driver have been assigned.\n\nDriver: {{driver_name}}\nDriver contact: {{driver_phone}}\nVehicle: {{vehicle_name}}\nVehicle number: {{vehicle_number}}\nPickup date/time: {{pickup_datetime}}\nPickup location: {{pickup_location}}\n\nHave a safe and comfortable journey!\nMunnar Dreams Holidays",
      "variables": [
        "customer_name",
        "driver_name",
        "driver_phone",
        "vehicle_name",
        "vehicle_number",
        "pickup_datetime",
        "pickup_location"
      ]
    },
    {
      "key": "thank_you_review_whatsapp",
      "name": "Thank You and Review Request",
      "channel": "whatsapp",
      "category": "post_trip",
      "subject": null,
      "body": "Dear {{customer_name}} 😊\n\nThank you for travelling with Munnar Dreams Holidays! We hope you had a memorable experience exploring Kerala. 🌿\n\nYour feedback means a lot to us. We would be grateful if you could share your experience here:\n{{review_url}}\n\nWarm regards,\nMunnar Dreams Holidays",
      "variables": [
        "customer_name",
        "review_url"
      ]
    },
    {
      "key": "booking_confirmation_email",
      "name": "Booking Confirmation Email",
      "channel": "email",
      "category": "booking",
      "subject": "Booking Confirmation — {{booking_code}} | Munnar Dreams Holidays",
      "body": "Dear {{customer_name}},\n\nGreetings from Munnar Dreams Holidays.\n\nWe are pleased to confirm your travel arrangements.\n\nBooking ID: {{booking_code}}\nTravel date: {{pickup_date}}\nPickup: {{pickup_location}}\nDrop: {{drop_location}}\nPassengers: {{passenger_count}}\n\nTotal amount: ₹{{total_amount}}\nAmount received: ₹{{net_paid}}\nBalance amount: ₹{{balance_amount}}\n\nPlease contact our travel desk if you need any assistance. We look forward to welcoming you to Kerala.\n\nWarm regards,\nMunnar Dreams Holidays\n{{company_phone}}\n{{company_email}}",
      "variables": [
        "customer_name",
        "booking_code",
        "pickup_date",
        "pickup_location",
        "drop_location",
        "passenger_count",
        "total_amount",
        "net_paid",
        "balance_amount",
        "company_phone",
        "company_email"
      ]
    },
    {
      "key": "quotation_email",
      "name": "Quotation Email",
      "channel": "email",
      "category": "quotation",
      "subject": "Travel Quotation — {{booking_code}} | Munnar Dreams Holidays",
      "body": "Dear {{customer_name}},\n\nThank you for contacting Munnar Dreams Holidays. Please find your travel quotation for booking reference {{booking_code}}.\n\nTravel dates: {{travel_date_range}}\nPassengers: {{passenger_count}}\nQuoted amount: ₹{{total_amount}}\n\nThe quotation is subject to the stated validity and availability. Please contact us to confirm the arrangements.\n\nRegards,\nMunnar Dreams Holidays\n{{company_phone}}",
      "variables": [
        "customer_name",
        "booking_code",
        "travel_date_range",
        "passenger_count",
        "total_amount",
        "company_phone"
      ]
    }
  ],
  "roles": [
    [
      "Administrator",
      "administrator",
      "Full system administration"
    ],
    [
      "Manager",
      "manager",
      "Bookings and operations oversight"
    ],
    [
      "Consultant",
      "consultant",
      "Customer inquiries, quotations and bookings"
    ],
    [
      "Accounts",
      "accounts",
      "Payments, refunds, expenses and financial reports"
    ],
    [
      "Operations",
      "operations",
      "Calendar, fleet, hotels and itineraries"
    ],
    [
      "Read Only",
      "read_only",
      "Read-only access to permitted modules"
    ]
  ],
  "permissions": [
    [
      "dashboard.view",
      "View dashboard"
    ],
    [
      "customers.view",
      "View customers"
    ],
    [
      "customers.create",
      "Create customers"
    ],
    [
      "customers.update",
      "Update customers"
    ],
    [
      "bookings.view",
      "View bookings"
    ],
    [
      "bookings.create",
      "Create bookings"
    ],
    [
      "bookings.update",
      "Update bookings"
    ],
    [
      "bookings.cancel",
      "Cancel bookings"
    ],
    [
      "bookings.internal_notes.view",
      "View staff-only booking notes"
    ],
    [
      "charges.manage",
      "Manage customer charges and discounts"
    ],
    [
      "payments.view",
      "View payment ledger"
    ],
    [
      "payments.create",
      "Record payments"
    ],
    [
      "payments.refund",
      "Record refunds"
    ],
    [
      "expenses.view",
      "View expenses"
    ],
    [
      "expenses.manage",
      "Create/update expenses"
    ],
    [
      "costs.view",
      "View supplier costs and margins"
    ],
    [
      "calendar.view",
      "View calendar"
    ],
    [
      "calendar.manage",
      "Create/update calendar events"
    ],
    [
      "fleet.view",
      "View fleet"
    ],
    [
      "fleet.manage",
      "Manage vehicles and drivers"
    ],
    [
      "assignments.override",
      "Override vehicle/driver conflicts"
    ],
    [
      "hotels.view",
      "View hotels"
    ],
    [
      "hotels.manage",
      "Manage hotels and room types"
    ],
    [
      "itinerary.manage",
      "Manage itineraries"
    ],
    [
      "communications.send",
      "Send email and prepare WhatsApp messages"
    ],
    [
      "templates.manage",
      "Manage message templates"
    ],
    [
      "documents.generate",
      "Generate booking documents"
    ],
    [
      "reports.view",
      "View reports"
    ],
    [
      "reports.financial.view",
      "View financial reports"
    ],
    [
      "users.manage",
      "Manage users and roles"
    ],
    [
      "settings.manage",
      "Manage application settings"
    ],
    [
      "audit.view",
      "View audit logs"
    ],
    [
      "exports.manage",
      "Export business data"
    ]
  ],
  "grants": {
    "administrator": [
      "dashboard.view",
      "customers.view",
      "customers.create",
      "customers.update",
      "bookings.view",
      "bookings.create",
      "bookings.update",
      "bookings.cancel",
      "bookings.internal_notes.view",
      "charges.manage",
      "payments.view",
      "payments.create",
      "payments.refund",
      "expenses.view",
      "expenses.manage",
      "costs.view",
      "calendar.view",
      "calendar.manage",
      "fleet.view",
      "fleet.manage",
      "assignments.override",
      "hotels.view",
      "hotels.manage",
      "itinerary.manage",
      "communications.send",
      "templates.manage",
      "documents.generate",
      "reports.view",
      "reports.financial.view",
      "users.manage",
      "settings.manage",
      "audit.view",
      "exports.manage"
    ],
    "manager": [
      "dashboard.view",
      "customers.view",
      "customers.create",
      "customers.update",
      "bookings.view",
      "bookings.create",
      "bookings.update",
      "bookings.cancel",
      "bookings.internal_notes.view",
      "charges.manage",
      "payments.view",
      "payments.create",
      "payments.refund",
      "expenses.view",
      "expenses.manage",
      "costs.view",
      "calendar.view",
      "calendar.manage",
      "fleet.view",
      "fleet.manage",
      "assignments.override",
      "hotels.view",
      "hotels.manage",
      "itinerary.manage",
      "communications.send",
      "templates.manage",
      "documents.generate",
      "reports.view",
      "reports.financial.view",
      "audit.view",
      "exports.manage"
    ],
    "consultant": [
      "dashboard.view",
      "customers.view",
      "customers.create",
      "customers.update",
      "bookings.view",
      "bookings.create",
      "bookings.update",
      "charges.manage",
      "payments.view",
      "payments.create",
      "calendar.view",
      "calendar.manage",
      "communications.send",
      "documents.generate",
      "reports.view"
    ],
    "accounts": [
      "dashboard.view",
      "customers.view",
      "bookings.view",
      "payments.view",
      "payments.create",
      "payments.refund",
      "expenses.view",
      "expenses.manage",
      "costs.view",
      "documents.generate",
      "reports.view",
      "reports.financial.view",
      "exports.manage"
    ],
    "operations": [
      "dashboard.view",
      "customers.view",
      "bookings.view",
      "calendar.view",
      "calendar.manage",
      "fleet.view",
      "fleet.manage",
      "hotels.view",
      "hotels.manage",
      "itinerary.manage",
      "documents.generate"
    ],
    "read_only": [
      "dashboard.view",
      "customers.view",
      "bookings.view",
      "calendar.view",
      "reports.view"
    ]
  }
};
if(typeof module!=="undefined") module.exports=MDHDocumentReference;
