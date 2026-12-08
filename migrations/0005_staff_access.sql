ALTER TABLE staff ADD COLUMN username TEXT;
ALTER TABLE staff ADD COLUMN password_hash TEXT;
ALTER TABLE staff ADD COLUMN permissions TEXT DEFAULT 'rentals,pos,customers';
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_username ON staff(username);
