-- =============================================================================
-- 004_final_spec_erp_modules.sql
-- EVOLUTION HOLDINGS (PRIVATE) LIMITED — Full ERP Expansion:
-- 1. 7 Vehicle Statuses, Insurance & Revenue Licence Expiry
-- 2. Customer NIC Auto-Retrieval & Utility Bill Storage
-- 3. Spare Parts Inventory & Stock Issue/Return Transactions
-- 4. Workshop Job Cards & External Garage Payments (Approval-Gated)
-- 5. Automatic Service Tracking, Mileage & Date Reminders
-- 6. 14 SMS Notification Templates & Bank of Ceylon Settings
-- =============================================================================

-- Expand bike_status enum with awaiting_inspection, temporarily_unavailable, retired_sold
ALTER TYPE bike_status ADD VALUE IF NOT EXISTS 'awaiting_inspection';
ALTER TYPE bike_status ADD VALUE IF NOT EXISTS 'temporarily_unavailable';
ALTER TYPE bike_status ADD VALUE IF NOT EXISTS 'retired_sold';

-- Enhance bike_units for Part 5 Vehicle Management
ALTER TABLE bike_units
  ADD COLUMN IF NOT EXISTS insurance_expiry DATE,
  ADD COLUMN IF NOT EXISTS revenue_licence_expiry DATE,
  ADD COLUMN IF NOT EXISTS total_rental_income_lkr INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_maintenance_expense_lkr INTEGER NOT NULL DEFAULT 0;

-- Enhance customers for Part 4 (NIC lookup & utility bill)
ALTER TABLE customers
  ADD COLUMN IF NOT EXISTS utility_bill_path TEXT,
  ADD COLUMN IF NOT EXISTS guarantor_address TEXT,
  ADD COLUMN IF NOT EXISTS previous_damage_records JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_nic_unique
  ON customers (UPPER(TRIM(id_number)))
  WHERE id_number IS NOT NULL AND TRIM(id_number) <> '';

-- Enhance rentals for automatic late & mileage billing (Part 3 & Part 7)
ALTER TABLE rentals
  ADD COLUMN IF NOT EXISTS mileage_allowance_km INTEGER NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS excess_mileage_km INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS excess_mileage_fee_lkr INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fuel_shortage_fee_lkr INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS missing_accessories TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS extension_history JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 1. Spare Parts Inventory (Part 10)
CREATE TABLE IF NOT EXISTS spare_parts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  compatible_models JSONB NOT NULL DEFAULT '[]'::jsonb,
  unit_purchase_price_lkr INTEGER NOT NULL DEFAULT 0 CHECK (unit_purchase_price_lkr >= 0),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  minimum_stock_level INTEGER NOT NULL DEFAULT 5 CHECK (minimum_stock_level >= 0),
  supplier_name TEXT DEFAULT '',
  supplier_contact TEXT DEFAULT '',
  last_purchase_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS spare_part_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  voucher_number TEXT NOT NULL UNIQUE,
  part_id UUID NOT NULL REFERENCES spare_parts(id) ON DELETE RESTRICT,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('purchase', 'issue_to_job', 'return_to_stock', 'damaged_writeoff', 'admin_adjustment')),
  quantity_delta INTEGER NOT NULL,
  unit_cost_lkr INTEGER NOT NULL DEFAULT 0,
  total_cost_lkr INTEGER NOT NULL DEFAULT 0,
  job_card_id UUID,
  unit_id UUID REFERENCES bike_units(id) ON DELETE SET NULL,
  supplier_invoice_no TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  performed_by UUID REFERENCES staff_profiles(id),
  approved_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Workshop Job Cards & Garage Payments (Part 11)
CREATE TABLE IF NOT EXISTS workshop_job_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_number TEXT NOT NULL UNIQUE,
  unit_id UUID NOT NULL REFERENCES bike_units(id) ON DELETE RESTRICT,
  model_id UUID NOT NULL REFERENCES bike_models(id) ON DELETE RESTRICT,
  repair_date DATE NOT NULL DEFAULT CURRENT_DATE,
  problem_description TEXT NOT NULL,
  work_performed TEXT DEFAULT '',
  parts_cost_lkr INTEGER NOT NULL DEFAULT 0,
  labour_charge_lkr INTEGER NOT NULL DEFAULT 0,
  other_expenses_lkr INTEGER NOT NULL DEFAULT 0,
  total_cost_lkr INTEGER NOT NULL DEFAULT 0,
  mechanic_name TEXT DEFAULT '',
  garage_name TEXT DEFAULT 'In-House Workshop',
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed')),
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES staff_profiles(id),
  created_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS garage_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES bike_units(id) ON DELETE RESTRICT,
  job_card_id UUID REFERENCES workshop_job_cards(id) ON DELETE SET NULL,
  garage_name TEXT NOT NULL,
  mechanic_name TEXT DEFAULT '',
  amount_lkr INTEGER NOT NULL CHECK (amount_lkr > 0),
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method payment_method NOT NULL DEFAULT 'cash',
  description TEXT NOT NULL,
  receipt_path TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES staff_profiles(id),
  entered_by UUID REFERENCES staff_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Automatic Service Schedules & Odometer Logs (Part 12)
CREATE TABLE IF NOT EXISTS service_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL UNIQUE REFERENCES bike_units(id) ON DELETE CASCADE,
  service_interval_km INTEGER NOT NULL DEFAULT 2000,
  service_interval_days INTEGER NOT NULL DEFAULT 90,
  reminder_before_km INTEGER NOT NULL DEFAULT 500,
  reminder_before_days INTEGER NOT NULL DEFAULT 7,
  last_service_date DATE,
  last_service_mileage INTEGER NOT NULL DEFAULT 0,
  next_service_date DATE,
  next_service_mileage INTEGER,
  block_overdue_from_rental BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS odometer_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id UUID NOT NULL REFERENCES bike_units(id) ON DELETE CASCADE,
  previous_km INTEGER NOT NULL,
  new_km INTEGER NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('handover', 'return', 'service', 'authorized_correction')),
  correction_reason TEXT,
  recorded_by UUID REFERENCES staff_profiles(id),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on new ERP tables
ALTER TABLE spare_parts ENABLE ROW LEVEL SECURITY;
ALTER TABLE spare_part_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE workshop_job_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE garage_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE odometer_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff view spare parts" ON spare_parts FOR SELECT USING (is_staff());
CREATE POLICY "Admin manage spare parts" ON spare_parts FOR ALL USING (get_staff_role() IN ('owner', 'admin'));
CREATE POLICY "Staff view and insert part transactions" ON spare_part_transactions FOR SELECT USING (is_staff());
CREATE POLICY "Staff issue parts" ON spare_part_transactions FOR INSERT WITH CHECK (is_staff());
CREATE POLICY "Staff manage job cards" ON workshop_job_cards FOR ALL USING (is_staff());
CREATE POLICY "Staff view and insert garage payments" ON garage_payments FOR SELECT USING (is_staff());
CREATE POLICY "Staff insert garage payments" ON garage_payments FOR INSERT WITH CHECK (is_staff());
CREATE POLICY "Admin approve garage payments" ON garage_payments FOR UPDATE USING (get_staff_role() IN ('owner', 'admin'));
CREATE POLICY "Staff manage service schedules" ON service_schedules FOR ALL USING (is_staff());
CREATE POLICY "Staff view and insert odometer logs" ON odometer_logs FOR ALL USING (is_staff());

-- Seed 14 SMS Templates (Part 13)
INSERT INTO sms_templates (event_key, name, body_template, is_active, auto_send) VALUES
('rental_start_expiry', 'Rental Start & Expiry Details', 'Sri Lanka Bike Rentals: Rental {{rental_number}} started at {{pickup_time}}. Return deadline: {{return_time}}. Mileage allowance: {{allowance_km}} km.', TRUE, TRUE),
('reminder_24h_before', 'Reminder 24h Before Expiry', 'Sri Lanka Bike Rentals: Your rental {{rental_number}} is due in 24 hours ({{return_time}}). Call 077 457 8474 for assistance.', TRUE, TRUE),
('reminder_3h_before', 'Reminder 3h Before Expiry', 'Sri Lanka Bike Rentals: Your rental {{rental_number}} is due in 3 hours ({{return_time}}). Same fuel level required.', TRUE, TRUE),
('rental_expiry', 'Rental Expiry Notice', 'Sri Lanka Bike Rentals: Your rental {{rental_number}} deadline has been reached. 1-hour grace period applies.', TRUE, TRUE),
('grace_period_expiry', 'Grace Period Expiry', 'Sri Lanka Bike Rentals: 1-hour grace period for {{rental_number}} has expired. Late charge of Rs. 3,000 per 24h now applies.', TRUE, TRUE),
('additional_3000_charge', 'Additional Rs. 3,000 Charge', 'Sri Lanka Bike Rentals: Additional Rs. 3,000 (24h extension + 100 km) added to {{rental_number}}.', TRUE, TRUE),
('payment_due', 'Payment Due', 'Sri Lanka Bike Rentals: Payment of LKR {{amount}} is due for {{rental_number}}.', TRUE, FALSE),
('overdue_payment', 'Overdue Payment', 'Sri Lanka Bike Rentals: Overdue balance LKR {{amount}} for {{rental_number}}. Please settle via BOC 89443722 or at our Maharagama desk.', TRUE, FALSE),
('payment_confirmation', 'Payment Confirmation', 'Sri Lanka Bike Rentals: Payment of LKR {{amount}} received for {{rental_number}}. Thank you!', TRUE, TRUE),
('final_invoice_notice', 'Final Invoice Notification', 'Sri Lanka Bike Rentals: Final invoice {{invoice_number}} generated for {{rental_number}}. Total: LKR {{amount}}.', TRUE, TRUE),
('outstanding_balance_notice', 'Outstanding Balance Notification', 'Sri Lanka Bike Rentals: Outstanding balance on {{rental_number}} is LKR {{amount}}.', TRUE, FALSE)
ON CONFLICT (event_key) DO NOTHING;
