CREATE TABLE IF NOT EXISTS bike_units (id TEXT PRIMARY KEY, plate_no TEXT UNIQUE NOT NULL, model_id TEXT REFERENCES bike_models(id), color TEXT, odometer INTEGER, status TEXT DEFAULT 'available', insurance_expiry TEXT, licence_expiry TEXT, notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
ALTER TABLE bike_models ADD COLUMN discount_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN unit_plate TEXT;
