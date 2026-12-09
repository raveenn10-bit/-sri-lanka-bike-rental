ALTER TABLE customers ADD COLUMN id_front_key TEXT;
ALTER TABLE customers ADD COLUMN id_back_key TEXT;
ALTER TABLE customers ADD COLUMN licence_key TEXT;
CREATE TABLE IF NOT EXISTS customer_requests (id TEXT PRIMARY KEY, full_name TEXT NOT NULL, nic TEXT, phone TEXT NOT NULL, email TEXT, message TEXT, status TEXT NOT NULL DEFAULT 'new', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
