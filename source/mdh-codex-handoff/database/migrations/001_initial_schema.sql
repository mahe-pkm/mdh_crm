-- MDH Booking System — initial schema reference
-- Target: MySQL 8.0+; charset utf8mb4
-- Apply through the project's migration runner, not by manually re-running in production.

CREATE DATABASE IF NOT EXISTS mdh_booking
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mdh_booking;

CREATE TABLE IF NOT EXISTS schema_migrations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  migration VARCHAR(190) NOT NULL UNIQUE,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS idempotency_keys (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  scope_key VARCHAR(120) NOT NULL,
  idempotency_key VARCHAR(120) NOT NULL,
  user_id BIGINT UNSIGNED NULL,
  response_status SMALLINT UNSIGNED NULL,
  response_body JSON NULL,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_idempotency_scope_key (scope_key, idempotency_key),
  INDEX idx_idempotency_expiry (expires_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS roles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  slug VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  is_system TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS permissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  permission_key VARCHAR(120) NOT NULL UNIQUE,
  description VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id BIGINT UNSIGNED NOT NULL,
  permission_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  mobile VARCHAR(40) NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id),
  INDEX idx_users_active_role (is_active, role_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS customers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  mobile_raw VARCHAR(40) NOT NULL,
  normalized_mobile VARCHAR(24) NULL,
  whatsapp_raw VARCHAR(40) NULL,
  normalized_whatsapp VARCHAR(24) NULL,
  email VARCHAR(190) NULL,
  country VARCHAR(100) NULL,
  preferred_language VARCHAR(20) NULL,
  whatsapp_opt_out TINYINT(1) NOT NULL DEFAULT 0,
  email_opt_out TINYINT(1) NOT NULL DEFAULT 0,
  customer_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_customers_name (name),
  INDEX idx_customers_mobile (normalized_mobile),
  INDEX idx_customers_whatsapp (normalized_whatsapp),
  INDEX idx_customers_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_sequences (
  sequence_year SMALLINT UNSIGNED PRIMARY KEY,
  last_number INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_code VARCHAR(32) NOT NULL UNIQUE,
  customer_id BIGINT UNSIGNED NOT NULL,
  booking_type VARCHAR(40) NOT NULL,
  booking_status VARCHAR(40) NOT NULL DEFAULT 'inquiry',
  booking_source VARCHAR(50) NULL,
  assigned_consultant_id BIGINT UNSIGNED NULL,
  booking_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  adults SMALLINT UNSIGNED NOT NULL DEFAULT 2,
  children SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  child_ages JSON NULL,
  package_name VARCHAR(180) NULL,
  travel_days SMALLINT UNSIGNED NULL,
  pickup_at DATETIME NULL,
  pickup_location VARCHAR(255) NULL,
  drop_at DATETIME NULL,
  drop_location VARCHAR(255) NULL,
  pricing_mode VARCHAR(20) NOT NULL DEFAULT 'itemized',
  discount_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  tax_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  special_requests TEXT NULL,
  internal_notes TEXT NULL,
  lost_reason VARCHAR(255) NULL,
  cancellation_reason VARCHAR(255) NULL,
  cancelled_at DATETIME NULL,
  completed_at DATETIME NULL,
  created_by BIGINT UNSIGNED NULL,
  updated_by BIGINT UNSIGNED NULL,
  lock_version INT UNSIGNED NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookings_customer FOREIGN KEY (customer_id) REFERENCES customers(id),
  CONSTRAINT fk_bookings_consultant FOREIGN KEY (assigned_consultant_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_bookings_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_bookings_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_bookings_pricing_mode CHECK (pricing_mode IN ('package','itemized')),
  CONSTRAINT chk_bookings_money CHECK (discount_amount >= 0 AND tax_amount >= 0 AND total_amount >= 0),
  CONSTRAINT chk_bookings_passengers CHECK (adults >= 0 AND children >= 0),
  INDEX idx_bookings_status_date (booking_status, booking_date),
  INDEX idx_bookings_type (booking_type),
  INDEX idx_bookings_pickup (pickup_at),
  INDEX idx_bookings_drop (drop_at),
  INDEX idx_bookings_consultant (assigned_consultant_id),
  INDEX idx_bookings_customer (customer_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_charges (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  charge_type VARCHAR(40) NOT NULL DEFAULT 'other',
  description VARCHAR(255) NOT NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  unit_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  line_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  is_customer_visible TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_charges_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT chk_booking_charges_values CHECK (quantity >= 0 AND unit_price >= 0 AND line_total >= 0),
  INDEX idx_booking_charges_booking (booking_id, sort_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_payments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  payment_kind VARCHAR(16) NOT NULL DEFAULT 'receipt',
  amount DECIMAL(12,2) NOT NULL,
  payment_method VARCHAR(40) NOT NULL,
  payment_date DATETIME NOT NULL,
  reference_number VARCHAR(120) NULL,
  idempotency_key VARCHAR(120) NULL UNIQUE,
  notes VARCHAR(500) NULL,
  recorded_by BIGINT UNSIGNED NULL,
  reversal_of_payment_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_booking_payments_user FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_booking_payments_reversal FOREIGN KEY (reversal_of_payment_id) REFERENCES booking_payments(id) ON DELETE SET NULL,
  CONSTRAINT chk_booking_payments_kind CHECK (payment_kind IN ('receipt','refund')),
  CONSTRAINT chk_booking_payments_amount CHECK (amount > 0),
  INDEX idx_booking_payments_booking_date (booking_id, payment_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_expenses (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  expense_type VARCHAR(50) NOT NULL DEFAULT 'other',
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  expense_date DATETIME NOT NULL,
  supplier_name VARCHAR(180) NULL,
  reference_number VARCHAR(120) NULL,
  notes TEXT NULL,
  recorded_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_expenses_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_booking_expenses_user FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_booking_expenses_amount CHECK (amount >= 0),
  INDEX idx_booking_expenses_booking_date (booking_id, expense_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS vehicles (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category VARCHAR(60) NOT NULL,
  make_model VARCHAR(120) NULL,
  registration_number VARCHAR(40) NOT NULL UNIQUE,
  seating_capacity SMALLINT UNSIGNED NOT NULL,
  is_ac TINYINT(1) NOT NULL DEFAULT 1,
  ownership_type VARCHAR(30) NULL,
  owner_name VARCHAR(160) NULL,
  owner_mobile VARCHAR(40) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_vehicles_category_status (category, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS drivers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(160) NOT NULL,
  mobile VARCHAR(40) NOT NULL,
  normalized_mobile VARCHAR(24) NULL,
  licence_number VARCHAR(80) NULL,
  licence_expiry DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_drivers_status (status),
  INDEX idx_drivers_mobile (normalized_mobile)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_vehicle_assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  vehicle_id BIGINT UNSIGNED NOT NULL,
  driver_id BIGINT UNSIGNED NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NOT NULL,
  pickup_location VARCHAR(255) NULL,
  drop_location VARCHAR(255) NULL,
  km_allowance INT UNSIGNED NULL,
  extra_km_rate DECIMAL(10,2) NULL,
  assignment_status VARCHAR(30) NOT NULL DEFAULT 'tentative',
  override_reason VARCHAR(255) NULL,
  operations_notes TEXT NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bva_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_bva_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(id),
  CONSTRAINT fk_bva_driver FOREIGN KEY (driver_id) REFERENCES drivers(id) ON DELETE SET NULL,
  CONSTRAINT fk_bva_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_bva_dates CHECK (ends_at >= starts_at),
  INDEX idx_bva_vehicle_dates (vehicle_id, starts_at, ends_at),
  INDEX idx_bva_driver_dates (driver_id, starts_at, ends_at),
  INDEX idx_bva_booking (booking_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hotels (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  destination VARCHAR(120) NULL,
  category VARCHAR(60) NULL,
  address TEXT NULL,
  contact_name VARCHAR(160) NULL,
  phone VARCHAR(40) NULL,
  email VARCHAR(190) NULL,
  map_url VARCHAR(500) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  internal_notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_hotels_name (name),
  INDEX idx_hotels_destination (destination),
  INDEX idx_hotels_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hotel_room_types (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  hotel_id BIGINT UNSIGNED NOT NULL,
  room_name VARCHAR(120) NOT NULL,
  max_occupancy SMALLINT UNSIGNED NULL,
  default_supplier_rate DECIMAL(12,2) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_room_types_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id),
  INDEX idx_room_types_hotel (hotel_id, is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_hotel_allocations (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  hotel_id BIGINT UNSIGNED NULL,
  room_type_id BIGINT UNSIGNED NULL,
  property_name_snapshot VARCHAR(180) NOT NULL,
  destination VARCHAR(120) NULL,
  hotel_category VARCHAR(60) NULL,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  room_count SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  extra_beds SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  meal_plan VARCHAR(50) NULL,
  supplier_cost DECIMAL(12,2) NULL,
  allocation_status VARCHAR(30) NOT NULL DEFAULT 'requested',
  confirmation_reference VARCHAR(120) NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bha_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_bha_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE SET NULL,
  CONSTRAINT fk_bha_room_type FOREIGN KEY (room_type_id) REFERENCES hotel_room_types(id) ON DELETE SET NULL,
  CONSTRAINT chk_bha_dates CHECK (check_out > check_in),
  CONSTRAINT chk_bha_rooms CHECK (room_count >= 1),
  CONSTRAINT chk_bha_supplier_cost CHECK (supplier_cost IS NULL OR supplier_cost >= 0),
  INDEX idx_bha_booking (booking_id),
  INDEX idx_bha_dates (check_in, check_out)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS packages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  code VARCHAR(60) NULL UNIQUE,
  duration_nights SMALLINT UNSIGNED NULL,
  duration_days SMALLINT UNSIGNED NULL,
  description TEXT NULL,
  default_selling_price DECIMAL(12,2) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_packages_active_name (is_active, name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  location VARCHAR(180) NULL,
  duration_minutes INT UNSIGNED NULL,
  default_selling_price DECIMAL(12,2) NULL,
  default_supplier_cost DECIMAL(12,2) NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_activities_active_name (is_active, name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_activities (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  activity_id BIGINT UNSIGNED NULL,
  activity_name_snapshot VARCHAR(180) NOT NULL,
  scheduled_at DATETIME NULL,
  participant_count SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  supplier_cost DECIMAL(12,2) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'requested',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_bact_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_bact_activity FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL,
  INDEX idx_bact_booking (booking_id),
  INDEX idx_bact_scheduled (scheduled_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_itinerary_days (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  day_number SMALLINT UNSIGNED NOT NULL,
  itinerary_date DATE NULL,
  title VARCHAR(180) NULL,
  route_summary VARCHAR(500) NULL,
  customer_description TEXT NULL,
  internal_notes TEXT NULL,
  hotel_allocation_id BIGINT UNSIGNED NULL,
  vehicle_assignment_id BIGINT UNSIGNED NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_itinerary_days_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_itinerary_days_hotel FOREIGN KEY (hotel_allocation_id) REFERENCES booking_hotel_allocations(id) ON DELETE SET NULL,
  CONSTRAINT fk_itinerary_days_vehicle FOREIGN KEY (vehicle_assignment_id) REFERENCES booking_vehicle_assignments(id) ON DELETE SET NULL,
  UNIQUE KEY uq_itinerary_day (booking_id, day_number),
  INDEX idx_itinerary_days_order (booking_id, sort_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_itinerary_stops (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  itinerary_day_id BIGINT UNSIGNED NOT NULL,
  stop_name VARCHAR(180) NOT NULL,
  location VARCHAR(255) NULL,
  estimated_start_time TIME NULL,
  estimated_duration_minutes INT UNSIGNED NULL,
  customer_description TEXT NULL,
  internal_notes TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_itinerary_stops_day FOREIGN KEY (itinerary_day_id) REFERENCES booking_itinerary_days(id),
  INDEX idx_itinerary_stops_order (itinerary_day_id, sort_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS follow_ups (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  assigned_user_id BIGINT UNSIGNED NULL,
  due_at DATETIME NOT NULL,
  title VARCHAR(180) NOT NULL,
  notes TEXT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  completed_at DATETIME NULL,
  completed_by BIGINT UNSIGNED NULL,
  snoozed_until DATETIME NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_followups_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_followups_assignee FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_followups_completed_by FOREIGN KEY (completed_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_followups_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_followups_due (status, due_at, assigned_user_id),
  INDEX idx_followups_booking (booking_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS calendar_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NULL,
  follow_up_id BIGINT UNSIGNED NULL,
  assigned_user_id BIGINT UNSIGNED NULL,
  event_type VARCHAR(50) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  starts_at DATETIME NOT NULL,
  ends_at DATETIME NULL,
  is_all_day TINYINT(1) NOT NULL DEFAULT 0,
  event_status VARCHAR(20) NOT NULL DEFAULT 'scheduled',
  source_event_key VARCHAR(150) NULL UNIQUE,
  source_type VARCHAR(50) NULL,
  source_id BIGINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_calendar_events_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
  CONSTRAINT fk_calendar_events_followup FOREIGN KEY (follow_up_id) REFERENCES follow_ups(id) ON DELETE SET NULL,
  CONSTRAINT fk_calendar_events_assignee FOREIGN KEY (assigned_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_calendar_events_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_calendar_events_start (starts_at, event_status),
  INDEX idx_calendar_events_assignee (assigned_user_id, starts_at),
  INDEX idx_calendar_events_booking (booking_id),
  INDEX idx_calendar_events_source (source_type, source_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS calendar_reminders (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  calendar_event_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  reminder_at DATETIME NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_at DATETIME NULL,
  processed_at DATETIME NULL,
  last_error VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_calendar_reminders_event FOREIGN KEY (calendar_event_id) REFERENCES calendar_events(id),
  CONSTRAINT fk_calendar_reminders_user FOREIGN KEY (user_id) REFERENCES users(id),
  UNIQUE KEY uq_reminder_event_user_time (calendar_event_id, user_id, reminder_at),
  INDEX idx_calendar_reminders_due (status, reminder_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS app_notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  notification_type VARCHAR(50) NOT NULL DEFAULT 'reminder',
  title VARCHAR(180) NOT NULL,
  body TEXT NULL,
  action_url VARCHAR(500) NULL,
  related_type VARCHAR(50) NULL,
  related_id BIGINT UNSIGNED NULL,
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_app_notifications_user FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_app_notifications_user_read (user_id, read_at, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS notification_jobs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  job_type VARCHAR(50) NOT NULL,
  payload JSON NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  scheduled_at DATETIME NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_at DATETIME NULL,
  processed_at DATETIME NULL,
  last_error VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_notification_jobs_due (status, scheduled_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS message_templates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  template_key VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(160) NOT NULL,
  channel VARCHAR(20) NOT NULL,
  category VARCHAR(50) NOT NULL,
  subject VARCHAR(255) NULL,
  body TEXT NOT NULL,
  language_code VARCHAR(12) NOT NULL DEFAULT 'en',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_message_templates_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_message_templates_channel_category (channel, category, is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS communication_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NULL,
  customer_id BIGINT UNSIGNED NULL,
  template_id BIGINT UNSIGNED NULL,
  channel VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL,
  recipient VARCHAR(190) NOT NULL,
  subject VARCHAR(255) NULL,
  body_snapshot TEXT NOT NULL,
  error_summary VARCHAR(500) NULL,
  initiated_by BIGINT UNSIGNED NULL,
  opened_at DATETIME NULL,
  sent_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_communication_logs_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
  CONSTRAINT fk_communication_logs_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_communication_logs_template FOREIGN KEY (template_id) REFERENCES message_templates(id) ON DELETE SET NULL,
  CONSTRAINT fk_communication_logs_user FOREIGN KEY (initiated_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_communication_logs_booking (booking_id, created_at),
  INDEX idx_communication_logs_customer (customer_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS booking_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  booking_id BIGINT UNSIGNED NOT NULL,
  document_type VARCHAR(40) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  storage_path VARCHAR(500) NOT NULL,
  mime_type VARCHAR(120) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  generated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_booking_documents_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_booking_documents_user FOREIGN KEY (generated_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_booking_documents_booking (booking_id, document_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS lookup_options (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  group_key VARCHAR(80) NOT NULL,
  option_key VARCHAR(100) NOT NULL,
  label VARCHAR(160) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_system TINYINT(1) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_lookup_group_option (group_key, option_key),
  INDEX idx_lookup_group_active (group_key, is_active, sort_order)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS settings (
  setting_key VARCHAR(120) PRIMARY KEY,
  setting_value JSON NOT NULL,
  is_secret TINYINT(1) NOT NULL DEFAULT 0,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_settings_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  before_data JSON NULL,
  after_data JSON NULL,
  request_id VARCHAR(80) NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activity_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_activity_logs_entity (entity_type, entity_id, created_at),
  INDEX idx_activity_logs_user_date (user_id, created_at)
) ENGINE=InnoDB;

-- Application migration runner should record this migration as applied after a successful run.
