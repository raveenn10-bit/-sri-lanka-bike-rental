-- Rental charge per extra helmet per day (first helmet is free). 0 keeps every existing rental's bill unchanged; new rentals store their agreed rate.
ALTER TABLE bookings ADD COLUMN extra_helmet_rate_lkr INTEGER NOT NULL DEFAULT 0;
