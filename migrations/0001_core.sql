CREATE TABLE IF NOT EXISTS bike_models (id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, category TEXT, engine_cc INTEGER, transmission TEXT,
  daily_rate_lkr INTEGER NOT NULL, weekly_rate_lkr INTEGER NOT NULL, monthly_rate_lkr INTEGER NOT NULL, deposit_lkr INTEGER NOT NULL,
  available_quantity INTEGER NOT NULL DEFAULT 0 CHECK (available_quantity >= 0), is_featured INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1,
  image_url TEXT, description TEXT, specs TEXT, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE, username TEXT UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('admin','employee','customer')),
  full_name TEXT, phone TEXT, must_change_password INTEGER DEFAULT 0, is_active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS customers (id TEXT PRIMARY KEY, user_id TEXT UNIQUE REFERENCES users(id), full_name TEXT NOT NULL, nic TEXT UNIQUE, phone TEXT NOT NULL, whatsapp TEXT, email TEXT, address TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS bookings (id TEXT PRIMARY KEY, booking_number TEXT UNIQUE NOT NULL, customer_id TEXT REFERENCES customers(id), model_id TEXT NOT NULL REFERENCES bike_models(id),
  customer_name TEXT, customer_phone TEXT, customer_email TEXT, rental_plan TEXT NOT NULL, pickup_at TEXT NOT NULL, return_at TEXT NOT NULL,
  agreed_rate_lkr INTEGER, estimated_rental_lkr INTEGER NOT NULL, deposit_lkr INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending', notes TEXT, idempotency_key TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS rentals (id TEXT PRIMARY KEY, booking_id TEXT UNIQUE REFERENCES bookings(id), unit_ref TEXT, start_at TEXT, due_at TEXT, returned_at TEXT, odometer_out INTEGER, odometer_in INTEGER,
  allowance_km INTEGER, late_charges_applied INTEGER DEFAULT 0, status TEXT DEFAULT 'active');
CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, booking_id TEXT REFERENCES bookings(id), amount_lkr INTEGER NOT NULL CHECK (amount_lkr > 0), method TEXT, kind TEXT, reference TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending_verification', attachment_key TEXT, verified_by TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS charges (id TEXT PRIMARY KEY, rental_id TEXT REFERENCES rentals(id), kind TEXT NOT NULL, seq INTEGER NOT NULL, amount_lkr INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE (rental_id, kind, seq));
CREATE TABLE IF NOT EXISTS invoices (id TEXT PRIMARY KEY, invoice_number TEXT UNIQUE NOT NULL, booking_id TEXT REFERENCES bookings(id), kind TEXT, total_lkr INTEGER, finalized INTEGER DEFAULT 0, pdf_key TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS spare_parts (id TEXT PRIMARY KEY, sku TEXT UNIQUE, name TEXT, qty INTEGER NOT NULL DEFAULT 0 CHECK (qty >= 0), unit_cost_lkr INTEGER, reorder_level INTEGER DEFAULT 2);
CREATE TABLE IF NOT EXISTS service_reminders (id TEXT PRIMARY KEY, unit_ref TEXT, due_km INTEGER, due_date TEXT, status TEXT DEFAULT 'upcoming');
CREATE TABLE IF NOT EXISTS audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT, action TEXT, entity TEXT, entity_id TEXT, detail TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_bookings_model ON bookings(model_id, status);
