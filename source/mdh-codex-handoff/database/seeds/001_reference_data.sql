-- MDH reference seed data. Safe to execute more than once.

INSERT IGNORE INTO roles (name, slug, description, is_system) VALUES
('Administrator', 'administrator', 'Full system administration', 1),
('Manager', 'manager', 'Bookings and operations oversight', 1),
('Consultant', 'consultant', 'Customer inquiries, quotations and bookings', 1),
('Accounts', 'accounts', 'Payments, refunds, expenses and financial reports', 1),
('Operations', 'operations', 'Calendar, fleet, hotels and itineraries', 1),
('Read Only', 'read_only', 'Read-only access to permitted modules', 1);

INSERT IGNORE INTO permissions (permission_key, description) VALUES
('dashboard.view', 'View dashboard'),
('customers.view', 'View customers'), ('customers.create', 'Create customers'), ('customers.update', 'Update customers'),
('bookings.view', 'View bookings'), ('bookings.create', 'Create bookings'), ('bookings.update', 'Update bookings'), ('bookings.cancel', 'Cancel bookings'),
('bookings.internal_notes.view', 'View staff-only booking notes'),
('charges.manage', 'Manage customer charges and discounts'),
('payments.view', 'View payment ledger'), ('payments.create', 'Record payments'), ('payments.refund', 'Record refunds'),
('expenses.view', 'View expenses'), ('expenses.manage', 'Create/update expenses'), ('costs.view', 'View supplier costs and margins'),
('calendar.view', 'View calendar'), ('calendar.manage', 'Create/update calendar events'),
('fleet.view', 'View fleet'), ('fleet.manage', 'Manage vehicles and drivers'), ('assignments.override', 'Override vehicle/driver conflicts'),
('hotels.view', 'View hotels'), ('hotels.manage', 'Manage hotels and room types'),
('itinerary.manage', 'Manage itineraries'), ('communications.send', 'Send email and prepare WhatsApp messages'),
('templates.manage', 'Manage message templates'), ('documents.generate', 'Generate booking documents'),
('reports.view', 'View reports'), ('reports.financial.view', 'View financial reports'),
('users.manage', 'Manage users and roles'), ('settings.manage', 'Manage application settings'),
('audit.view', 'View audit logs'), ('exports.manage', 'Export business data');

INSERT IGNORE INTO lookup_options (group_key, option_key, label, sort_order, is_system) VALUES
('booking_type','cab_only','Cab Only',1,1),
('booking_type','hotel_only','Hotel Only',2,1),
('booking_type','tour_package','Tour Package',3,1),
('booking_type','full_kerala_package','Full Kerala Package',4,1),
('booking_type','activity_experience','Activity / Experience',5,1),
('booking_type','custom_package','Custom Package',6,1),
('booking_status','inquiry','Inquiry',1,1),
('booking_status','quotation_sent','Quotation Sent',2,1),
('booking_status','follow_up_required','Follow-up Required',3,1),
('booking_status','negotiation','Negotiation',4,1),
('booking_status','confirmed','Confirmed',5,1),
('booking_status','advance_paid','Advance Paid',6,1),
('booking_status','on_trip','On Trip',7,1),
('booking_status','completed','Completed',8,1),
('booking_status','cancelled','Cancelled',9,1),
('booking_status','lost','Lost',10,1),
('booking_source','whatsapp','WhatsApp',1,0),
('booking_source','website','Website',2,0),
('booking_source','phone','Phone',3,0),
('booking_source','instagram','Instagram',4,0),
('booking_source','tripadvisor','TripAdvisor',5,0),
('booking_source','walk_in','Walk-in',6,0),
('booking_source','referral','Referral',7,0),
('booking_source','other','Other',8,0),
('vehicle_category','sedan','Sedan',1,0),
('vehicle_category','ertiga','Ertiga',2,0),
('vehicle_category','innova','Innova',3,0),
('vehicle_category','innova_crysta','Innova Crysta',4,0),
('vehicle_category','tempo_traveller','Tempo Traveller',5,0),
('hotel_category','budget','Budget',1,0),
('hotel_category','standard','Standard',2,0),
('hotel_category','deluxe','Deluxe',3,0),
('hotel_category','premium','Premium',4,0),
('hotel_category','luxury','Luxury',5,0),
('hotel_category','five_star','5 Star',6,0),
('payment_method','cash','Cash',1,0),
('payment_method','upi','UPI',2,0),
('payment_method','bank_transfer','Bank Transfer',3,0),
('payment_method','card','Card',4,0),
('payment_method','other','Other',5,0),
('calendar_event_type','pickup','Customer Pickup',1,0),
('calendar_event_type','drop','Customer Drop',2,0),
('calendar_event_type','hotel_checkin','Hotel Check-in',3,0),
('calendar_event_type','hotel_checkout','Hotel Check-out',4,0),
('calendar_event_type','activity','Activity / Sightseeing',5,0),
('calendar_event_type','driver_assignment','Driver Assignment',6,0),
('calendar_event_type','payment_due','Payment Due',7,0),
('calendar_event_type','follow_up','Customer Follow-up',8,0),
('calendar_event_type','staff_task','Staff Task',9,0),
('calendar_event_type','custom','Custom Event',10,0);

-- Admin role receives all permissions. Other roles should be assigned least-privilege grants
-- by the application seed logic or a reviewed role-permission matrix.
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.slug = 'administrator';


-- Least-privilege starting grants. An Administrator can adjust this matrix in the UI.
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'manager'
  AND p.permission_key IN (
    'dashboard.view','customers.view','customers.create','customers.update',
    'bookings.view','bookings.create','bookings.update','bookings.cancel','bookings.internal_notes.view',
    'charges.manage','payments.view','payments.create','payments.refund','expenses.view','expenses.manage','costs.view',
    'calendar.view','calendar.manage','fleet.view','fleet.manage','assignments.override',
    'hotels.view','hotels.manage','itinerary.manage','communications.send','templates.manage',
    'documents.generate','reports.view','reports.financial.view','audit.view','exports.manage'
  );

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'consultant'
  AND p.permission_key IN (
    'dashboard.view','customers.view','customers.create','customers.update',
    'bookings.view','bookings.create','bookings.update','charges.manage',
    'payments.view','payments.create','calendar.view','calendar.manage',
    'communications.send','documents.generate','reports.view'
  );

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'accounts'
  AND p.permission_key IN (
    'dashboard.view','customers.view','bookings.view','payments.view','payments.create','payments.refund',
    'expenses.view','expenses.manage','costs.view','documents.generate','reports.view','reports.financial.view','exports.manage'
  );

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'operations'
  AND p.permission_key IN (
    'dashboard.view','customers.view','bookings.view','calendar.view','calendar.manage',
    'fleet.view','fleet.manage','hotels.view','hotels.manage','itinerary.manage','documents.generate'
  );

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p
WHERE r.slug = 'read_only'
  AND p.permission_key IN ('dashboard.view','customers.view','bookings.view','calendar.view','reports.view');
