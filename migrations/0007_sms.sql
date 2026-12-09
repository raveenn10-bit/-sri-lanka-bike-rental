CREATE TABLE IF NOT EXISTS sms_templates (id TEXT PRIMARY KEY, name TEXT NOT NULL, body TEXT NOT NULL, auto_send INTEGER NOT NULL DEFAULT 0, sort INTEGER DEFAULT 0);
INSERT OR IGNORE INTO sms_templates (id,name,body,auto_send,sort) VALUES
('advance_received','Advance received','Dear {name}, we received your advance of Rs.{amount} for {bike}. Booking {booking}. Thank you! - Sri Lanka Bike Rentals 0774578474',1,1),
('rental_started','Bike handed over','Hi {name}, your {bike} ({plate}) rental has started. Please return by {return_date}. Balance: Rs.{balance}. Ride safe! - SLBR',1,2),
('return_reminder','Return reminder','Hi {name}, reminder: your {bike} is due back on {return_date}. Need more days? Call 0774578474 - SLBR',0,3),
('rental_extended','Rental extended','Hi {name}, your {bike} rental is extended. New return time: {return_date}. Balance: Rs.{balance}. - SLBR',1,4),
('payment_received','Payment received','Dear {name}, payment of Rs.{amount} received for {booking}. Balance: Rs.{balance}. Thank you! - SLBR',1,5),
('returned_thanks','Bike returned - thank you','Thank you {name} for riding with Sri Lanka Bike Rentals! {bike} returned. Final total Rs.{total}, balance Rs.{balance}. See you again!',1,6),
('balance_due','Balance due','Dear {name}, Rs.{balance} is due for booking {booking}. Pay via BOC Maharagama A/C 89443722 (EVOLUTION HOLDINGS PVT LTD). - SLBR',0,7),
('late_charge','Late return charge','Hi {name}, your {bike} is overdue. A late charge of Rs.3,000 per 24h applies. Please return soon or call 0774578474 - SLBR',0,8),
('wish_poya','Poya day wish','Wishing you a peaceful and blessed Poya day, {name}! - Sri Lanka Bike Rentals',0,9),
('wish_new_year','Sinhala & Tamil New Year','Suba Aluth Avuruddak Wewa! Happy New Year {name} from Sri Lanka Bike Rentals.',0,10),
('wish_christmas','Christmas & New Year','Merry Christmas and a Happy New Year {name}! Thank you for riding with SLBR.',0,11),
('promo','Special offer','Hi {name}! Special offer this month at Sri Lanka Bike Rentals. Call 0774578474 to book. - SLBR',0,12);
