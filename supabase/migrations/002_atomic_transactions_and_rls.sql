-- =============================================================================
-- 002_atomic_transactions_and_rls.sql
-- Atomic Inventory RPCs, Row Level Security & Storage Policies
-- =============================================================================

-- Helper: Get current authenticated staff role
CREATE OR REPLACE FUNCTION get_staff_role()
RETURNS staff_role
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM staff_profiles
  WHERE id = auth.uid() AND is_active = TRUE
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM staff_profiles
    WHERE id = auth.uid() AND is_active = TRUE
  );
$$;

-- =============================================================================
-- ATOMIC RPC 1: Create Public Online Booking (Prevents overbooking & duplicates)
-- =============================================================================
CREATE OR REPLACE FUNCTION create_public_booking(
  p_model_id UUID,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_email TEXT,
  p_rental_plan rental_plan,
  p_pickup_at TIMESTAMPTZ,
  p_return_at TIMESTAMPTZ,
  p_estimated_rental_lkr INTEGER,
  p_security_deposit_lkr INTEGER,
  p_additional_requirements TEXT DEFAULT ''
)
RETURNS bookings
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_model bike_models%ROWTYPE;
  v_booking bookings%ROWTYPE;
  v_requires_approval BOOLEAN := TRUE;
  v_duplicate_count INTEGER;
  v_booking_num TEXT;
BEGIN
  IF p_return_at <= p_pickup_at THEN
    RAISE EXCEPTION 'Return date/time must be after pickup date/time';
  END IF;

  -- Lock model row to prevent concurrent overbooking
  SELECT * INTO v_model FROM bike_models WHERE id = p_model_id AND is_active = TRUE FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected bike model is not available';
  END IF;

  IF v_model.available_quantity <= 0 THEN
    RAISE EXCEPTION 'This bike model is currently unavailable';
  END IF;

  -- Prevent duplicate active/pending bookings for same phone + model + overlapping window
  SELECT COUNT(*) INTO v_duplicate_count
  FROM bookings
  WHERE model_id = p_model_id
    AND customer_phone = p_customer_phone
    AND status IN ('pending', 'approved')
    AND (pickup_at, return_at) OVERLAPS (p_pickup_at, p_return_at);

  IF v_duplicate_count > 0 THEN
    RAISE EXCEPTION 'A booking request already exists for this phone number and dates';
  END IF;

  -- Check configurable approval setting
  SELECT COALESCE((value->>'online_booking_requires_approval')::boolean, TRUE)
  INTO v_requires_approval
  FROM website_settings
  WHERE key = 'booking_rules'
  LIMIT 1;

  v_booking_num := 'BK-' || TO_CHAR(NOW() AT TIME ZONE 'Asia/Colombo', 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 5));

  INSERT INTO bookings (
    booking_number, model_id, customer_name, customer_phone, customer_email,
    rental_plan, pickup_at, return_at, estimated_rental_lkr, security_deposit_lkr,
    total_estimated_lkr, helmet_included, additional_requirements,
    status, requires_approval
  ) VALUES (
    v_booking_num, p_model_id, p_customer_name, p_customer_phone, p_customer_email,
    p_rental_plan, p_pickup_at, p_return_at, p_estimated_rental_lkr, p_security_deposit_lkr,
    p_estimated_rental_lkr + p_security_deposit_lkr, TRUE, COALESCE(p_additional_requirements, ''),
    CASE WHEN v_requires_approval THEN 'pending'::booking_status ELSE 'approved'::booking_status END,
    v_requires_approval
  ) RETURNING * INTO v_booking;

  RETURN v_booking;
END;
$$;

-- =============================================================================
-- ATOMIC RPC 2: POS Checkout / Confirm Bike Handover
-- Decrements available_quantity atomically, prevents negative inventory
-- =============================================================================
CREATE OR REPLACE FUNCTION pos_checkout_rental(
  p_customer_id UUID,
  p_model_id UUID,
  p_unit_id UUID,
  p_booking_id UUID,
  p_rental_plan rental_plan,
  p_pickup_at TIMESTAMPTZ,
  p_expected_return_at TIMESTAMPTZ,
  p_rental_charge_lkr INTEGER,
  p_discount_lkr INTEGER,
  p_security_deposit_lkr INTEGER,
  p_initial_rental_payment_lkr INTEGER,
  p_payment_method payment_method,
  p_pickup_mileage INTEGER DEFAULT 0,
  p_pickup_fuel_level TEXT DEFAULT 'Half',
  p_pickup_condition_notes TEXT DEFAULT '',
  p_agreement_signed BOOLEAN DEFAULT TRUE,
  p_customer_signature TEXT DEFAULT NULL,
  p_staff_signature TEXT DEFAULT NULL
)
RETURNS rentals
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_role staff_role;
  v_model bike_models%ROWTYPE;
  v_unit bike_units%ROWTYPE;
  v_rental rentals%ROWTYPE;
  v_total_charges INTEGER;
  v_outstanding INTEGER;
  v_rental_num TEXT;
  v_doc_num TEXT;
  v_receipt_num TEXT;
BEGIN
  v_role := get_staff_role();
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: Active staff account required';
  END IF;

  -- Lock bike model
  SELECT * INTO v_model FROM bike_models WHERE id = p_model_id FOR UPDATE;
  IF NOT FOUND OR v_model.available_quantity <= 0 THEN
    RAISE EXCEPTION 'No available quantity left for this bike model';
  END IF;

  -- If specific unit selected, lock & verify
  IF p_unit_id IS NOT NULL THEN
    SELECT * INTO v_unit FROM bike_units WHERE id = p_unit_id AND model_id = p_model_id FOR UPDATE;
    IF NOT FOUND OR v_unit.status <> 'available' THEN
      RAISE EXCEPTION 'Selected bike unit is not available for checkout';
    END IF;
    UPDATE bike_units SET status = 'rented', updated_at = NOW() WHERE id = p_unit_id;
  END IF;

  -- Decrement public availability
  UPDATE bike_models
  SET available_quantity = available_quantity - 1,
      updated_at = NOW()
  WHERE id = p_model_id;

  v_total_charges := GREATEST(0, p_rental_charge_lkr - COALESCE(p_discount_lkr, 0));
  v_outstanding := GREATEST(0, v_total_charges - COALESCE(p_initial_rental_payment_lkr, 0));
  v_rental_num := 'RNT-' || TO_CHAR(NOW() AT TIME ZONE 'Asia/Colombo', 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 5));

  INSERT INTO rentals (
    rental_number, booking_id, customer_id, model_id, unit_id, rental_plan,
    pickup_at, expected_return_at, pickup_mileage, pickup_fuel_level,
    pickup_condition_notes, rental_charge_lkr, discount_lkr, total_charges_lkr,
    paid_amount_lkr, outstanding_balance_lkr, security_deposit_held_lkr,
    status, agreement_signed, customer_signature_data, staff_signature_data, created_by
  ) VALUES (
    v_rental_num, p_booking_id, p_customer_id, p_model_id, p_unit_id, p_rental_plan,
    p_pickup_at, p_expected_return_at, COALESCE(p_pickup_mileage, 0), COALESCE(p_pickup_fuel_level, 'Half'),
    COALESCE(p_pickup_condition_notes, ''), p_rental_charge_lkr, COALESCE(p_discount_lkr, 0), v_total_charges,
    COALESCE(p_initial_rental_payment_lkr, 0), v_outstanding, COALESCE(p_security_deposit_lkr, 0),
    'active', COALESCE(p_agreement_signed, FALSE), p_customer_signature, p_staff_signature, auth.uid()
  ) RETURNING * INTO v_rental;

  -- Mark booking converted if linked
  IF p_booking_id IS NOT NULL THEN
    UPDATE bookings SET status = 'converted', updated_at = NOW() WHERE id = p_booking_id;
  END IF;

  -- Record rental payment (revenue) if > 0
  IF COALESCE(p_initial_rental_payment_lkr, 0) > 0 THEN
    v_receipt_num := 'RCP-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8));
    INSERT INTO payments (
      receipt_number, rental_id, customer_id, payment_type, payment_method,
      amount_lkr, is_deposit_liability, notes, recorded_by
    ) VALUES (
      v_receipt_num, v_rental.id, p_customer_id,
      CASE WHEN v_outstanding = 0 THEN 'rental_payment'::payment_type ELSE 'advance'::payment_type END,
      p_payment_method, p_initial_rental_payment_lkr, FALSE,
      'Initial rental payment at POS handover', auth.uid()
    );
  END IF;

  -- Record security deposit (liability, NOT revenue) if > 0
  IF COALESCE(p_security_deposit_lkr, 0) > 0 THEN
    v_receipt_num := 'DEP-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8));
    INSERT INTO payments (
      receipt_number, rental_id, customer_id, payment_type, payment_method,
      amount_lkr, is_deposit_liability, notes, recorded_by
    ) VALUES (
      v_receipt_num, v_rental.id, p_customer_id, 'deposit_collection'::payment_type,
      p_payment_method, p_security_deposit_lkr, TRUE,
      'Refundable security deposit held', auth.uid()
    );
  END IF;

  -- Generate Rental Invoice
  v_doc_num := 'INV-' || TO_CHAR(NOW() AT TIME ZONE 'Asia/Colombo', 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 5));
  INSERT INTO invoices (
    document_number, invoice_type, rental_id, customer_id,
    subtotal_lkr, discount_lkr, total_lkr, paid_lkr, balance_due_lkr,
    deposit_held_lkr, is_paid, issued_by
  ) VALUES (
    v_doc_num, 'rental_invoice', v_rental.id, p_customer_id,
    p_rental_charge_lkr, COALESCE(p_discount_lkr, 0), v_total_charges,
    COALESCE(p_initial_rental_payment_lkr, 0), v_outstanding,
    COALESCE(p_security_deposit_lkr, 0), (v_outstanding = 0), auth.uid()
  );

  -- Audit log
  INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, new_data)
  VALUES (auth.uid(), v_role::text, 'POS_CHECKOUT', 'rental', v_rental.id::text, to_jsonb(v_rental));

  RETURN v_rental;
END;
$$;

-- =============================================================================
-- ATOMIC RPC 3: Process Rental Return (Prevents duplicate returns)
-- =============================================================================
CREATE OR REPLACE FUNCTION process_rental_return(
  p_rental_id UUID,
  p_actual_return_at TIMESTAMPTZ,
  p_return_mileage INTEGER,
  p_return_fuel_level TEXT,
  p_return_condition_notes TEXT,
  p_approved_late_fee_lkr INTEGER DEFAULT 0,
  p_approved_damage_fee_lkr INTEGER DEFAULT 0,
  p_final_payment_lkr INTEGER DEFAULT 0,
  p_deposit_refund_lkr INTEGER DEFAULT 0,
  p_deposit_deducted_lkr INTEGER DEFAULT 0,
  p_payment_method payment_method DEFAULT 'cash',
  p_approve_as_available BOOLEAN DEFAULT TRUE,
  p_send_to_maintenance BOOLEAN DEFAULT FALSE
)
RETURNS rentals
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_role staff_role;
  v_rental rentals%ROWTYPE;
  v_new_total INTEGER;
  v_new_paid INTEGER;
  v_new_outstanding INTEGER;
  v_receipt_num TEXT;
  v_doc_num TEXT;
BEGIN
  v_role := get_staff_role();
  IF v_role IS NULL THEN
    RAISE EXCEPTION 'Unauthorized: Active staff account required';
  END IF;

  -- Lock rental row to prevent duplicate return
  SELECT * INTO v_rental FROM rentals WHERE id = p_rental_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rental record not found';
  END IF;
  IF v_rental.status NOT IN ('active', 'overdue') THEN
    RAISE EXCEPTION 'Rental is already closed (status: %)', v_rental.status;
  END IF;

  v_new_total := GREATEST(0, v_rental.rental_charge_lkr - v_rental.discount_lkr + COALESCE(p_approved_late_fee_lkr, 0) + COALESCE(p_approved_damage_fee_lkr, 0));
  v_new_paid := v_rental.paid_amount_lkr + COALESCE(p_final_payment_lkr, 0) + COALESCE(p_deposit_deducted_lkr, 0);
  v_new_outstanding := GREATEST(0, v_new_total - v_new_paid);

  UPDATE rentals SET
    actual_return_at = p_actual_return_at,
    return_mileage = p_return_mileage,
    return_fuel_level = p_return_fuel_level,
    return_condition_notes = COALESCE(p_return_condition_notes, ''),
    approved_late_fee_lkr = COALESCE(p_approved_late_fee_lkr, 0),
    approved_damage_fee_lkr = COALESCE(p_approved_damage_fee_lkr, 0),
    total_charges_lkr = v_new_total,
    paid_amount_lkr = v_new_paid,
    outstanding_balance_lkr = v_new_outstanding,
    security_deposit_refunded_lkr = COALESCE(p_deposit_refund_lkr, 0),
    security_deposit_deducted_lkr = COALESCE(p_deposit_deducted_lkr, 0),
    status = 'completed',
    returned_by = auth.uid(),
    updated_at = NOW()
  WHERE id = p_rental_id
  RETURNING * INTO v_rental;

  -- Update unit & model availability
  IF v_rental.unit_id IS NOT NULL THEN
    UPDATE bike_units
    SET status = CASE
      WHEN p_send_to_maintenance THEN 'under_maintenance'::bike_status
      WHEN p_approve_as_available THEN 'available'::bike_status
      ELSE 'inactive'::bike_status
    END,
    mileage_km = GREATEST(mileage_km, COALESCE(p_return_mileage, 0)),
    updated_at = NOW()
    WHERE id = v_rental.unit_id;
  END IF;

  IF p_approve_as_available AND NOT p_send_to_maintenance THEN
    UPDATE bike_models
    SET available_quantity = available_quantity + 1,
        updated_at = NOW()
    WHERE id = v_rental.model_id;
  END IF;

  -- Record final settlement payment (revenue)
  IF COALESCE(p_final_payment_lkr, 0) > 0 THEN
    v_receipt_num := 'RCP-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8));
    INSERT INTO payments (
      receipt_number, rental_id, customer_id, payment_type, payment_method,
      amount_lkr, is_deposit_liability, notes, recorded_by
    ) VALUES (
      v_receipt_num, v_rental.id, v_rental.customer_id, 'final_settlement',
      p_payment_method, p_final_payment_lkr, FALSE, 'Final settlement on return', auth.uid()
    );
  END IF;

  -- Record deposit refund (liability reduction)
  IF COALESCE(p_deposit_refund_lkr, 0) > 0 THEN
    v_receipt_num := 'REF-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 8));
    INSERT INTO payments (
      receipt_number, rental_id, customer_id, payment_type, payment_method,
      amount_lkr, is_deposit_liability, notes, recorded_by
    ) VALUES (
      v_receipt_num, v_rental.id, v_rental.customer_id, 'deposit_refund',
      p_payment_method, p_deposit_refund_lkr, TRUE, 'Security deposit refunded on return', auth.uid()
    );
  END IF;

  -- Final Return Receipt
  v_doc_num := 'RET-' || TO_CHAR(NOW() AT TIME ZONE 'Asia/Colombo', 'YYYYMMDD') || '-' || UPPER(SUBSTRING(gen_random_uuid()::text, 1, 5));
  INSERT INTO invoices (
    document_number, invoice_type, rental_id, customer_id,
    subtotal_lkr, discount_lkr, extra_charges_lkr, total_lkr, paid_lkr,
    balance_due_lkr, deposit_held_lkr, is_paid, issued_by
  ) VALUES (
    v_doc_num, 'final_return_receipt', v_rental.id, v_rental.customer_id,
    v_rental.rental_charge_lkr, v_rental.discount_lkr,
    COALESCE(p_approved_late_fee_lkr, 0) + COALESCE(p_approved_damage_fee_lkr, 0),
    v_new_total, v_new_paid, v_new_outstanding,
    GREATEST(0, v_rental.security_deposit_held_lkr - COALESCE(p_deposit_refund_lkr, 0) - COALESCE(p_deposit_deducted_lkr, 0)),
    (v_new_outstanding = 0), auth.uid()
  );

  INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, new_data)
  VALUES (auth.uid(), v_role::text, 'RENTAL_RETURN', 'rental', v_rental.id::text, to_jsonb(v_rental));

  RETURN v_rental;
END;
$$;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
ALTER TABLE staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bike_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE bike_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE bike_maintenance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (Strictly approved public data only)
CREATE POLICY "Public can view active bike models" ON bike_models
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "Public can view public website settings" ON website_settings
  FOR SELECT USING (is_public = TRUE);

-- Staff Read/Write Policies
CREATE POLICY "Staff can read own profile and admins read all" ON staff_profiles
  FOR SELECT USING (id = auth.uid() OR get_staff_role() IN ('owner', 'admin'));

CREATE POLICY "Owner and admin manage staff" ON staff_profiles
  FOR ALL USING (get_staff_role() IN ('owner', 'admin'));

CREATE POLICY "Owner and admin manage bike models" ON bike_models
  FOR ALL USING (get_staff_role() IN ('owner', 'admin'));

CREATE POLICY "Staff view bike units" ON bike_units
  FOR SELECT USING (is_staff());

CREATE POLICY "Owner and admin manage bike units" ON bike_units
  FOR ALL USING (get_staff_role() IN ('owner', 'admin', 'rental_staff'));

CREATE POLICY "Staff manage maintenance logs" ON bike_maintenance_logs
  FOR ALL USING (is_staff());

CREATE POLICY "Staff manage customers" ON customers
  FOR ALL USING (is_staff());

CREATE POLICY "Staff manage bookings" ON bookings
  FOR ALL USING (is_staff());

CREATE POLICY "Staff manage rentals" ON rentals
  FOR ALL USING (is_staff());

CREATE POLICY "Staff view and record payments" ON payments
  FOR SELECT USING (is_staff());

CREATE POLICY "Staff insert payments" ON payments
  FOR INSERT WITH CHECK (is_staff());

CREATE POLICY "Staff manage invoices" ON invoices
  FOR ALL USING (is_staff());

CREATE POLICY "Owner admin cashier manage expenses" ON expenses
  FOR ALL USING (get_staff_role() IN ('owner', 'admin', 'cashier'));

CREATE POLICY "Staff view sms templates and logs" ON sms_templates
  FOR SELECT USING (is_staff());

CREATE POLICY "Owner and admin manage sms templates" ON sms_templates
  FOR ALL USING (get_staff_role() IN ('owner', 'admin'));

CREATE POLICY "Staff insert and view sms logs" ON sms_logs
  FOR ALL USING (is_staff());

CREATE POLICY "Owner and admin manage website settings" ON website_settings
  FOR ALL USING (get_staff_role() IN ('owner', 'admin'));

CREATE POLICY "Owner and admin view audit logs" ON audit_logs
  FOR SELECT USING (get_staff_role() IN ('owner', 'admin'));

CREATE POLICY "Staff insert audit logs" ON audit_logs
  FOR INSERT WITH CHECK (is_staff());

-- Private Storage Buckets
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('customer-documents', 'customer-documents', FALSE),
  ('rental-condition-photos', 'rental-condition-photos', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Staff access customer documents" ON storage.objects
  FOR ALL USING (bucket_id IN ('customer-documents', 'rental-condition-photos') AND is_staff());
