// One config drives the API whitelist and the ERP module UI.
export type Col = { key: string; label: string; type?: "text" | "number" | "date" | "select" | "bool" | "image" | "model"; options?: string[] };
export type TableCfg = { table: string; title: string; cols: Col[]; order: string; adminOnly?: boolean; section: string; readOnly?: boolean };
const money = (key: string, label: string): Col => ({ key, label, type: "number" });
export const TABLES: Record<string, TableCfg> = {
  bike_models: { section: "fleet", table: "bike_models", title: "Bike models, prices & stock (scooters shown first; lower order = earlier)", order: "CASE WHEN category='scooter' THEN 0 ELSE 1 END, sort_order, daily_rate_lkr", cols: [
    { key: "name", label: "Model" }, money("daily_rate_lkr", "Daily"), money("weekly_rate_lkr", "Weekly"), money("monthly_rate_lkr", "Monthly"),
    money("deposit_lkr", "Deposit"), { key: "discount_pct", label: "Discount %", type: "number" }, { key: "available_quantity", label: "Available", type: "number" },
    { key: "category", label: "Type", type: "select", options: ["scooter", "motorcycle"] }, { key: "engine_cc", label: "cc", type: "number" }, { key: "transmission", label: "Transmission" },
    { key: "image_url", label: "Photo", type: "image" }, { key: "description", label: "Description" }, { key: "sort_order", label: "Display order", type: "number" }, { key: "is_featured", label: "Featured", type: "bool" }, { key: "is_active", label: "Active (website & POS)", type: "bool" }] },
  locations: { section: "fleet", table: "locations", title: "Pickup & drop-off locations", order: "sort, name", cols: [
    { key: "name", label: "Location" }, money("pickup_charge_lkr", "Pickup charge"), money("dropoff_charge_lkr", "Drop-off charge"), { key: "sort", label: "Order", type: "number" }, { key: "is_active", label: "Available", type: "bool" }] },
  bike_units: { section: "fleet", table: "bike_units", title: "Bikes by number plate", order: "plate_no", cols: [
    { key: "plate_no", label: "Number plate" }, { key: "model_id", label: "Model", type: "model" }, { key: "color", label: "Colour" }, { key: "odometer", label: "Odometer", type: "number" },
    { key: "status", label: "Status", type: "select", options: ["available", "rented", "inspection", "maintenance", "blocked"] },
    { key: "insurance_expiry", label: "Insurance expiry", type: "date" }, { key: "licence_expiry", label: "Revenue licence expiry", type: "date" }, { key: "notes", label: "Notes" }] },
  customers: { section: "customers", table: "customers", title: "Customers", order: "created_at DESC", cols: [
    { key: "full_name", label: "Name" }, { key: "nic", label: "NIC" }, { key: "phone", label: "Phone" }, { key: "whatsapp", label: "WhatsApp" }, { key: "email", label: "Email" }, { key: "address", label: "Address" }] },
  payments: { section: "finance", table: "payments", title: "Payments & receipts", order: "created_at DESC", cols: [
    { key: "booking_id", label: "Booking ref" }, money("amount_lkr", "Amount"), { key: "method", label: "Method", type: "select", options: ["cash", "bank transfer", "card"] },
    { key: "kind", label: "Type", type: "select", options: ["advance", "balance", "deposit", "refund"] }, { key: "reference", label: "Reference" },
    { key: "status", label: "Status", type: "select", options: ["pending_verification", "confirmed", "rejected"] }] },
  expenses: { section: "finance", table: "expenses", title: "Expenses", order: "created_at DESC", cols: [
    { key: "expense_date", label: "Date", type: "date" }, { key: "category", label: "Category", type: "select", options: ["fuel", "repairs", "parts", "salary", "rent", "utilities", "other"] },
    { key: "description", label: "Description" }, money("amount_lkr", "Amount"), { key: "status", label: "Status", type: "select", options: ["pending", "approved", "rejected"] }] },
  job_cards: { section: "fleet", table: "job_cards", title: "Workshop job cards & service", order: "created_at DESC", cols: [
    { key: "job_date", label: "Date", type: "date" }, { key: "bike", label: "Bike / unit" }, { key: "odometer", label: "Odometer", type: "number" }, { key: "work", label: "Work done" },
    money("parts_cost_lkr", "Parts"), money("labour_lkr", "Labour"), { key: "garage", label: "Garage" }, { key: "next_service_km", label: "Next service km", type: "number" },
    { key: "next_service_date", label: "Next service date", type: "date" }, { key: "status", label: "Status", type: "select", options: ["open", "in_progress", "done"] }] },
  spare_parts: { section: "fleet", table: "spare_parts", title: "Spare parts stock", order: "name", cols: [
    { key: "sku", label: "SKU" }, { key: "name", label: "Part" }, { key: "qty", label: "In stock", type: "number" }, { key: "sold_qty", label: "Sold", type: "number" },
    money("unit_cost_lkr", "Buy price"), money("sell_price_lkr", "Sell price"), { key: "reorder_level", label: "Reorder at", type: "number" }] },
  part_sales: { section: "finance", table: "part_sales", title: "Parts sales", order: "created_at DESC", readOnly: true, cols: [
    { key: "created_at", label: "Time" }, { key: "sale_no", label: "Sale no." }, { key: "customer_name", label: "Customer" }, money("subtotal_lkr", "Subtotal"), money("discount_lkr", "Discount"),
    money("total_lkr", "Total"), money("cost_lkr", "Cost"), { key: "method", label: "Method" }] },
  staff: { section: "website", table: "staff", title: "Staff members", order: "created_at DESC", adminOnly: true, cols: [
    { key: "full_name", label: "Name" }, { key: "role", label: "Role", type: "select", options: ["admin", "employee", "cashier", "mechanic"] }, { key: "phone", label: "Phone" }, { key: "email", label: "Email" }, { key: "is_active", label: "Active", type: "bool" }] },
  sms_logs: { section: "customers", table: "sms_logs", title: "SMS log (simulated until gateway configured)", order: "created_at DESC", cols: [
    { key: "phone", label: "Phone" }, { key: "template", label: "Template", type: "select", options: ["booking_confirmation", "payment_confirmation", "expiry_reminder", "late_charge", "final_invoice", "manual"] },
    { key: "message", label: "Message" }, { key: "status", label: "Status" }] },
  settings: { section: "website", table: "settings", title: "Website & business settings", order: "setting_key", adminOnly: true, cols: [{ key: "setting_key", label: "Setting" }, { key: "value", label: "Value" }] },
  reviews: { section: "website", table: "reviews", title: "Customer reviews (only real feedback, with the customer's permission)", order: "created_at DESC", cols: [
    { key: "name", label: "Customer name" }, { key: "country", label: "Country / city" }, { key: "rating", label: "Stars (1-5)", type: "number" }, { key: "text", label: "What they said" },
    { key: "source", label: "Source", type: "select", options: ["Google", "WhatsApp", "TripAdvisor", "Facebook", "In person"] }, { key: "photo", label: "Photo", type: "image" }, { key: "is_published", label: "Show on website", type: "bool" }] },
  audit_logs: { section: "reports", table: "audit_logs", title: "Audit logs", order: "id DESC", adminOnly: true, readOnly: true, cols: [
    { key: "created_at", label: "Time" }, { key: "actor", label: "By" }, { key: "action", label: "Action" }, { key: "entity", label: "Entity" }, { key: "detail", label: "Detail" }] },
};
