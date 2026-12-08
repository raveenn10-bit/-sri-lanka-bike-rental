-- =============================================================================
-- 001_initial_schema.sql
-- Sri Lanka Bike Rentals — Core PostgreSQL Schema
-- Built by Harsh Apex Digital Solutions
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE staff_role AS ENUM ('owner', 'admin', 'cashier', 'rental_staff');
CREATE TYPE bike_category AS ENUM ('scooter', 'motorcycle');
CREATE TYPE bike_status AS ENUM ('available', 'reserved', 'rented', 'overdue', 'under_maintenance', 'inactive');
CREATE TYPE rental_plan AS ENUM ('daily', 'weekly', 'monthly');
CREATE TYPE booking_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled', 'converted');
CREATE TYPE rental_status AS ENUM ('active', 'overdue', 'completed', 'cancelled');
CREATE TYPE payment_method AS ENUM ('cash', 'bank_transfer', 'card', 'other');
CREATE TYPE payment_type AS ENUM (
  'advance',
  'rental_payment',
  'final_settlement',
  'deposit_collection',
  'deposit_refund',
  'damage_fee',
  'late_fee'
);
CREATE TYPE invoice_type AS ENUM (
  'quotation',
  'booking_confirmation',
  'rental_invoice',
  'advance_receipt',
  'full_payment_receipt',
  'deposit_receipt',
  'deposit_refund_receipt',
  'final_return_receipt'
);
CREATE TYPE sms_status AS ENUM ('queued', 'sent', 'failed', 'skipped');

-- 1. Staff Profiles
CREATE TABLE staff_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  role staff_role NOT NULL DEFAULT 'rental_staff',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Bike Models (Publicly visible attributes + available_quantity)
CREATE TABLE bike_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category bike_category NOT NULL,
  engine_cc INTEGER NOT NULL,
  transmission TEXT NOT NULL,
  fuel_type TEXT NOT NULL DEFAULT 'Petrol',
  daily_rate_lkr INTEGER NOT NULL CHECK (daily_rate_lkr > 0),
  weekly_rate_lkr INTEGER NOT NULL CHECK (weekly_rate_lkr > 0),
  monthly_rate_lkr INTEGER NOT NULL CHECK (monthly_rate_lkr > 0),
  deposit_lkr INTEGER NOT NULL CHECK (deposit_lkr >= 0),
  available_quantity INTEGER NOT NULL DEFAULT 0 CHECK (available_quantity >= 0),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  image_url TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Individual Bike Units (Strictly Internal — NEVER exposed publicly)
CREATE TABLE bike_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id UUID NOT NULL REFERENCES bike_models(id) ON DELETE RESTRICT,
  internal_code TEXT NOT NULL UNIQUE,
  registration_number TEXT UNIQUE,
  manufacturing_year INTEGER,
  current_condition TEXT NOT NULL DEFAULT 'Good',
  mileage_km INTEGER NOT NULL DEFAULT 0 CHECK (mileage_km >= 0),
  status bike_status NOT NULL DEFAULT 'available',
  internal_notes TEXT DEFAULT '',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Bike Maintenance Logs
CREATE TABLE bike_maintenance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID REFERENCES bike_units(id) ON DELETE SET NULL,
  model_id UUID NOT NULL REFERENCES bike_models(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  cost_lkr INTEGER NOT NULL DEFAULT 0 CHECK (cost_lkr >= 0),
  service_date DATE NOT NULL DEFAULT CURRENT_DATE,
  next_service_km INTEGER,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('scheduled', 'in_progress', 'completed')),
  performed_by TEXT DEFAULT '',
  created_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Customers (Strictly Internal — Protected by RLS)
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  whatsapp_number TEXT,
  email TEXT,
  address TEXT,
  id_type TEXT NOT NULL DEFAULT 'nic' CHECK (id_type IN ('nic', 'passport')),
  id_number TEXT,
  driving_licence_no TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  guarantor_name TEXT,
  guarantor_phone TEXT,
  guarantor_nic TEXT,
  document_paths JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Online Bookings
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_number TEXT NOT NULL UNIQUE,
  model_id UUID NOT NULL REFERENCES bike_models(id) ON DELETE RESTRICT,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT,
  rental_plan rental_plan NOT NULL DEFAULT 'daily',
  pickup_at TIMESTAMPTZ NOT NULL,
  return_at TIMESTAMPTZ NOT NULL,
  estimated_rental_lkr INTEGER NOT NULL CHECK (estimated_rental_lkr >= 0),
  security_deposit_lkr INTEGER NOT NULL CHECK (security_deposit_lkr >= 0),
  total_estimated_lkr INTEGER NOT NULL CHECK (total_estimated_lkr >= 0),
  helmet_included BOOLEAN NOT NULL DEFAULT TRUE,
  additional_requirements TEXT DEFAULT '',
  status booking_status NOT NULL DEFAULT 'pending',
  requires_approval BOOLEAN NOT NULL DEFAULT TRUE,
  approved_by UUID REFERENCES staff_profiles(id),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_booking_dates CHECK (return_at > pickup_at)
);

-- 7. Active & Completed Rentals
CREATE TABLE rentals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_number TEXT NOT NULL UNIQUE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  model_id UUID NOT NULL REFERENCES bike_models(id) ON DELETE RESTRICT,
  unit_id UUID REFERENCES bike_units(id) ON DELETE SET NULL,
  rental_plan rental_plan NOT NULL,
  pickup_at TIMESTAMPTZ NOT NULL,
  expected_return_at TIMESTAMPTZ NOT NULL,
  actual_return_at TIMESTAMPTZ,
  pickup_mileage INTEGER DEFAULT 0,
  return_mileage INTEGER,
  pickup_fuel_level TEXT DEFAULT 'Half',
  return_fuel_level TEXT,
  pickup_condition_notes TEXT DEFAULT '',
  return_condition_notes TEXT DEFAULT '',
  pickup_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  return_photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  rental_charge_lkr INTEGER NOT NULL CHECK (rental_charge_lkr >= 0),
  discount_lkr INTEGER NOT NULL DEFAULT 0 CHECK (discount_lkr >= 0),
  approved_late_fee_lkr INTEGER NOT NULL DEFAULT 0 CHECK (approved_late_fee_lkr >= 0),
  approved_damage_fee_lkr INTEGER NOT NULL DEFAULT 0 CHECK (approved_damage_fee_lkr >= 0),
  total_charges_lkr INTEGER NOT NULL CHECK (total_charges_lkr >= 0),
  paid_amount_lkr INTEGER NOT NULL DEFAULT 0 CHECK (paid_amount_lkr >= 0),
  outstanding_balance_lkr INTEGER NOT NULL DEFAULT 0 CHECK (outstanding_balance_lkr >= 0),
  security_deposit_held_lkr INTEGER NOT NULL DEFAULT 0 CHECK (security_deposit_held_lkr >= 0),
  security_deposit_refunded_lkr INTEGER NOT NULL DEFAULT 0 CHECK (security_deposit_refunded_lkr >= 0),
  security_deposit_deducted_lkr INTEGER NOT NULL DEFAULT 0 CHECK (security_deposit_deducted_lkr >= 0),
  status rental_status NOT NULL DEFAULT 'active',
  agreement_signed BOOLEAN NOT NULL DEFAULT FALSE,
  customer_signature_data TEXT,
  staff_signature_data TEXT,
  created_by UUID REFERENCES staff_profiles(id),
  returned_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Payments Ledger (Deposits flagged as is_deposit_liability = TRUE)
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number TEXT NOT NULL UNIQUE,
  rental_id UUID REFERENCES rentals(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  payment_type payment_type NOT NULL,
  payment_method payment_method NOT NULL DEFAULT 'cash',
  amount_lkr INTEGER NOT NULL CHECK (amount_lkr >= 0),
  reference_no TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  is_deposit_liability BOOLEAN NOT NULL DEFAULT FALSE,
  recorded_by UUID REFERENCES staff_profiles(id),
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Invoices & Receipts
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_number TEXT NOT NULL UNIQUE,
  invoice_type invoice_type NOT NULL,
  rental_id UUID REFERENCES rentals(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  subtotal_lkr INTEGER NOT NULL DEFAULT 0,
  discount_lkr INTEGER NOT NULL DEFAULT 0,
  extra_charges_lkr INTEGER NOT NULL DEFAULT 0,
  total_lkr INTEGER NOT NULL DEFAULT 0,
  paid_lkr INTEGER NOT NULL DEFAULT 0,
  balance_due_lkr INTEGER NOT NULL DEFAULT 0,
  deposit_held_lkr INTEGER NOT NULL DEFAULT 0,
  is_paid BOOLEAN NOT NULL DEFAULT FALSE,
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  issued_by UUID REFERENCES staff_profiles(id),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Expenses
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('maintenance', 'fuel', 'rent', 'utilities', 'salaries', 'marketing', 'insurance', 'other')),
  description TEXT NOT NULL,
  amount_lkr INTEGER NOT NULL CHECK (amount_lkr >= 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  unit_id UUID REFERENCES bike_units(id) ON DELETE SET NULL,
  vendor TEXT DEFAULT '',
  receipt_ref TEXT DEFAULT '',
  recorded_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. SMS Templates & Logs
CREATE TABLE sms_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  body_template TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  auto_send BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sms_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  message_body TEXT NOT NULL,
  status sms_status NOT NULL DEFAULT 'queued',
  provider_response JSONB DEFAULT '{}'::jsonb,
  related_entity_type TEXT,
  related_entity_id UUID,
  idempotency_key TEXT UNIQUE,
  sent_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Website Management & Configurable Pending Rules
CREATE TABLE website_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID REFERENCES staff_profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Audit Logs
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES staff_profiles(id),
  actor_email TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  old_data JSONB,
  new_data JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Public-Safe View (Never exposes internal units, reg numbers, years, or total fleet)
CREATE OR REPLACE VIEW public_bike_catalogue AS
SELECT
  id,
  slug,
  name,
  category,
  engine_cc,
  transmission,
  fuel_type,
  daily_rate_lkr,
  weekly_rate_lkr,
  monthly_rate_lkr,
  deposit_lkr,
  available_quantity,
  is_featured,
  is_active,
  image_url,
  description,
  specs
FROM bike_models
WHERE is_active = TRUE;

-- Indexes for performance
CREATE INDEX idx_bike_models_slug ON bike_models(slug);
CREATE INDEX idx_bike_units_model_status ON bike_units(model_id, status);
CREATE INDEX idx_bookings_status_dates ON bookings(status, pickup_at, return_at);
CREATE INDEX idx_rentals_status ON rentals(status);
CREATE INDEX idx_rentals_customer ON rentals(customer_id);
CREATE INDEX idx_payments_rental ON payments(rental_id);
CREATE INDEX idx_payments_paid_at ON payments(paid_at);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);
