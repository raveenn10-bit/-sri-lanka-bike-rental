CREATE TABLE IF NOT EXISTS otp_codes (id TEXT PRIMARY KEY, phone TEXT NOT NULL, purpose TEXT NOT NULL, code_hash TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, verified INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0, expires_at TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
ALTER TABLE bookings ADD COLUMN reminder_sent_at TEXT;
INSERT OR IGNORE INTO sms_templates (id,name,body,auto_send,sort) VALUES
('due_reminder','Due time reminder (6h before)','Dear {name}, your {bike} rental ends today at {return_time}. Please return the bike or make payment before this time. As per your rental agreement, late charges of Rs.3,000 per 24 hours apply after the due time. Call 0774578474 - SLB Rentals',1,3),
('otp','OTP verification','Your Sri Lanka Bike Rentals verification code is {code}. Valid for 10 minutes. Share it only with our staff at the counter.',1,0);
INSERT OR IGNORE INTO settings (id,setting_key,value) VALUES ('otp.required','otp.required','1');
