-- Dec 2026 requirements: customer type, photo, ratings, bans, locations, helmets, wash/oil, late rate, amount overrides, garage parts, fleet order
ALTER TABLE customers ADD COLUMN customer_type TEXT NOT NULL DEFAULT 'local';
ALTER TABLE customers ADD COLUMN photo_key TEXT;
ALTER TABLE customers ADD COLUMN is_banned INTEGER NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN ban_reason TEXT;
ALTER TABLE customers ADD COLUMN banned_at TEXT;
ALTER TABLE customers ADD COLUMN banned_by TEXT;
ALTER TABLE customers ADD COLUMN guarantor_verified INTEGER NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN phone_verified INTEGER NOT NULL DEFAULT 0;

ALTER TABLE bookings ADD COLUMN customer_type TEXT;
ALTER TABLE bookings ADD COLUMN started_at TEXT;
ALTER TABLE bookings ADD COLUMN actual_return_at TEXT;
ALTER TABLE bookings ADD COLUMN rental_override_lkr INTEGER;
ALTER TABLE bookings ADD COLUMN discount_pct INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN late_rate_lkr INTEGER NOT NULL DEFAULT 3000;
ALTER TABLE bookings ADD COLUMN pickup_location TEXT;
ALTER TABLE bookings ADD COLUMN dropoff_location TEXT;
ALTER TABLE bookings ADD COLUMN location_charge_lkr INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN helmets_out INTEGER NOT NULL DEFAULT 1;
ALTER TABLE bookings ADD COLUMN helmets_in INTEGER;
ALTER TABLE bookings ADD COLUMN helmet_rate_lkr INTEGER NOT NULL DEFAULT 4300;
ALTER TABLE bookings ADD COLUMN service_kind TEXT;
ALTER TABLE bookings ADD COLUMN service_charge_lkr INTEGER NOT NULL DEFAULT 0;
ALTER TABLE bookings ADD COLUMN rating INTEGER;
ALTER TABLE bookings ADD COLUMN rating_note TEXT;
ALTER TABLE bookings ADD COLUMN rated_by TEXT;
ALTER TABLE bookings ADD COLUMN usd_rate REAL;
ALTER TABLE bookings ADD COLUMN doc_override_by TEXT;

CREATE TABLE IF NOT EXISTS locations (id TEXT PRIMARY KEY, name TEXT NOT NULL, pickup_charge_lkr INTEGER NOT NULL DEFAULT 0, dropoff_charge_lkr INTEGER NOT NULL DEFAULT 0, is_active INTEGER NOT NULL DEFAULT 1, sort INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
INSERT OR IGNORE INTO locations (id,name,pickup_charge_lkr,dropoff_charge_lkr,is_active,sort) VALUES
 ('office','Our office (Pannipitiya)',0,0,1,0),('dikwella','Dikwella',5000,5000,1,1),('katunayake','Katunayake (Airport)',5000,5000,1,2);

ALTER TABLE job_cards ADD COLUMN parts_used TEXT;
ALTER TABLE job_cards ADD COLUMN created_by TEXT;

ALTER TABLE bike_models ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

UPDATE settings SET value='RIDE THE ISLAND. LIVE THE FREEDOM.' WHERE setting_key='site.heroHeadline';
UPDATE settings SET value='077 457 8474' WHERE setting_key='site.primaryPhone';
INSERT OR IGNORE INTO sms_templates (id,name,body,auto_send,sort) VALUES
('booking_confirmed','Future booking confirmed','Dear {name}, your booking {booking} is confirmed. Bike: {bike}. Pickup: {pickup_date}. Return: {return_date}. Pickup at {pickup_location}. Once confirmed, cancellations, refunds and changes are not permitted. Call 0774578474 - SLBR',1,2);
UPDATE sms_templates SET body=replace(body,'Rs.3,000 per 24h','Rs.{late_rate} per 24h') WHERE id IN ('late_notice','late_charge','due_reminder');
