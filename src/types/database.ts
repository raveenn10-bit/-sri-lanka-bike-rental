export type StaffRole = "owner" | "admin" | "cashier" | "rental_staff";
export type BikeCategory = "scooter" | "motorcycle";
export type BikeStatus =
  | "available"
  | "reserved"
  | "rented"
  | "overdue"
  | "under_maintenance"
  | "inactive";
export type RentalPlan = "daily" | "weekly" | "monthly";
export type BookingStatus = "pending" | "approved" | "rejected" | "cancelled" | "converted";
export type RentalStatus = "active" | "overdue" | "completed" | "cancelled";
export type PaymentMethod = "cash" | "bank_transfer" | "card" | "other";
export type PaymentType =
  | "advance"
  | "rental_payment"
  | "final_settlement"
  | "deposit_collection"
  | "deposit_refund"
  | "damage_fee"
  | "late_fee";

export type InvoiceType =
  | "quotation"
  | "booking_confirmation"
  | "rental_invoice"
  | "advance_receipt"
  | "full_payment_receipt"
  | "deposit_receipt"
  | "deposit_refund_receipt"
  | "final_return_receipt";

export interface PublicBikeModel {
  id: string;
  slug: string;
  name: string;
  category: BikeCategory;
  engine_cc: number;
  transmission: string;
  fuel_type: string;
  daily_rate_lkr: number;
  weekly_rate_lkr: number;
  monthly_rate_lkr: number;
  deposit_lkr: number;
  available_quantity: number;
  is_featured: boolean;
  is_active: boolean;
  image_url: string;
  description: string;
  specs: Record<string, string>;
}

export interface BikeUnit {
  id: string;
  model_id: string;
  internal_code: string;
  registration_number: string | null;
  manufacturing_year: number | null;
  current_condition: string;
  mileage_km: number;
  status: BikeStatus;
  internal_notes: string;
  photos: string[];
  created_at: string;
}

export interface CustomerRecord {
  id: string;
  full_name: string;
  phone: string;
  whatsapp_number: string | null;
  email: string | null;
  address: string | null;
  id_type: "nic" | "passport";
  id_number: string | null;
  driving_licence_no: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  guarantor_name: string | null;
  guarantor_phone: string | null;
  guarantor_nic: string | null;
  document_paths: string[];
  notes: string;
  created_at: string;
}

export interface BookingRecord {
  id: string;
  booking_number: string;
  model_id: string;
  bike_name?: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  rental_plan: RentalPlan;
  pickup_at: string;
  return_at: string;
  estimated_rental_lkr: number;
  security_deposit_lkr: number;
  total_estimated_lkr: number;
  helmet_included: boolean;
  additional_requirements: string;
  status: BookingStatus;
  requires_approval: boolean;
  created_at: string;
}

export interface RentalRecord {
  id: string;
  rental_number: string;
  booking_id: string | null;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  model_id: string;
  bike_name?: string;
  unit_id: string | null;
  unit_code?: string;
  rental_plan: RentalPlan;
  pickup_at: string;
  expected_return_at: string;
  actual_return_at: string | null;
  pickup_mileage: number;
  return_mileage: number | null;
  pickup_fuel_level: string;
  return_fuel_level: string | null;
  pickup_condition_notes: string;
  return_condition_notes: string;
  rental_charge_lkr: number;
  discount_lkr: number;
  approved_late_fee_lkr: number;
  approved_damage_fee_lkr: number;
  total_charges_lkr: number;
  paid_amount_lkr: number;
  outstanding_balance_lkr: number;
  security_deposit_held_lkr: number;
  security_deposit_refunded_lkr: number;
  security_deposit_deducted_lkr: number;
  status: RentalStatus;
  agreement_signed: boolean;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  receipt_number: string;
  rental_id: string | null;
  customer_id: string;
  customer_name?: string;
  payment_type: PaymentType;
  payment_method: PaymentMethod;
  amount_lkr: number;
  reference_no: string;
  notes: string;
  is_deposit_liability: boolean;
  paid_at: string;
}

export interface ExpenseRecord {
  id: string;
  category: "maintenance" | "fuel" | "rent" | "utilities" | "salaries" | "marketing" | "insurance" | "other";
  description: string;
  amount_lkr: number;
  expense_date: string;
  unit_id: string | null;
  vendor: string;
  receipt_ref: string;
}
