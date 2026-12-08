-- =============================================================================
-- 003_seed_data.sql
-- Official Customer-Approved Bike Catalogue (38 Initial Available Bikes)
-- + Default SMS Templates + Configurable Business Rules
-- =============================================================================

INSERT INTO bike_models (
  slug, name, category, engine_cc, transmission, fuel_type,
  daily_rate_lkr, weekly_rate_lkr, monthly_rate_lkr, deposit_lkr,
  available_quantity, is_featured, is_active, image_url, description, specs
) VALUES
(
  'honda-dio-bs3',
  'Honda Dio BS3',
  'scooter',
  110,
  'Automatic (CVT)',
  'Petrol',
  2000, 10000, 32000, 10000,
  8, TRUE, TRUE,
  '/images/bikes/honda-dio-bs3.webp',
  'Reliable, agile 110cc automatic scooter ideal for Colombo city commuting and short coastal hops. Easy handling with under-seat storage and complimentary helmet.',
  '{"engine": "109.2cc Air-Cooled", "mileage": "~50 km/L", "fuelTank": "5.3 L", "seatHeight": "765 mm", "brakes": "Drum (CBS)"}'::jsonb
),
(
  'honda-dio-bs4',
  'Honda Dio BS4',
  'scooter',
  110,
  'Automatic (CVT)',
  'Petrol',
  2300, 12000, 35000, 10000,
  12, TRUE, TRUE,
  '/images/bikes/honda-dio-bs4.webp',
  'Refined BS4-generation Honda Dio with crisp LED headlamp, AHO safety lighting, and smooth CVT acceleration for daily and weekly Sri Lanka travel.',
  '{"engine": "109.2cc HET BS4", "mileage": "~55 km/L", "fuelTank": "5.3 L", "seatHeight": "765 mm", "brakes": "Combi Brake System"}'::jsonb
),
(
  'honda-dio-dx',
  'Honda Dio DX',
  'scooter',
  110,
  'Automatic (CVT)',
  'Petrol',
  2500, 14000, 40000, 10000,
  4, TRUE, TRUE,
  '/images/bikes/honda-dio-dx.webp',
  'Deluxe edition Honda Dio DX featuring digital instrument cluster, gold-finished rims, and effortless ride comfort for city and beach routes.',
  '{"engine": "109.2cc HET", "mileage": "~55 km/L", "fuelTank": "5.3 L", "seatHeight": "765 mm", "cluster": "Digital Meter"}'::jsonb
),
(
  'tvs-wego',
  'TVS Wego',
  'scooter',
  110,
  'Automatic (CVT)',
  'Petrol',
  2500, 12000, 32000, 10000,
  2, FALSE, TRUE,
  '/images/bikes/tvs-wego.webp',
  'Balanced metal-body 110cc scooter with 12-inch alloy wheels for extra stability on varied Sri Lankan road surfaces.',
  '{"engine": "109.7cc CVTi", "mileage": "~50 km/L", "fuelTank": "5.0 L", "wheels": "12-inch Alloy", "body": "Metal Body"}'::jsonb
),
(
  'tvs-ntorq',
  'TVS Ntorq',
  'scooter',
  125,
  'Automatic (CVT)',
  'Petrol',
  2500, 15000, 38000, 10000,
  4, TRUE, TRUE,
  '/images/bikes/tvs-ntorq.webp',
  'Sporty 125cc performance scooter with front disc brake, strong mid-range torque for hill climbs, and comfortable two-up seating.',
  '{"engine": "124.8cc 3-Valve", "mileage": "~45 km/L", "fuelTank": "5.8 L", "brakes": "Front Disc / Rear Drum", "power": "9.38 PS"}'::jsonb
),
(
  'bajaj-pulsar-150',
  'Bajaj Pulsar 150',
  'motorcycle',
  150,
  '5-Speed Manual',
  'Petrol',
  3000, 15000, 40000, 15000,
  2, TRUE, TRUE,
  '/images/bikes/bajaj-pulsar-150.webp',
  'Iconic 150cc touring motorcycle built for longer island-wide routes, hill country climbs, and confident highway cruising.',
  '{"engine": "149.5cc DTS-i", "mileage": "~45 km/L", "fuelTank": "15 L", "gears": "5-Speed Manual", "brakes": "Front Disc"}'::jsonb
),
(
  'yamaha-fz-v2',
  'Yamaha FZ V2',
  'motorcycle',
  150,
  '5-Speed Manual',
  'Petrol',
  3500, 17500, 50000, 15000,
  3, TRUE, TRUE,
  '/images/bikes/yamaha-fz-v2.webp',
  'Fuel-injected 150cc naked streetfighter with wide rear radial tire, upright ergonomics, and planted cornering for Ella and coastal highways.',
  '{"engine": "149cc Blue Core FI", "mileage": "~45 km/L", "fuelTank": "12 L", "gears": "5-Speed Manual", "tire": "Wide Radial Rear"}'::jsonb
),
(
  'bajaj-ct100',
  'Bajaj CT100',
  'motorcycle',
  100,
  '4-Speed Manual',
  'Petrol',
  2300, 12000, 35000, 10000,
  3, FALSE, TRUE,
  '/images/bikes/bajaj-ct100.webp',
  'Ultra-economical 100cc manual commuter motorcycle with lightweight handling and exceptional fuel efficiency for daily and monthly riders.',
  '{"engine": "102cc 4-Stroke", "mileage": "~70 km/L", "fuelTank": "10.5 L", "gears": "4-Speed Manual", "weight": "115 kg"}'::jsonb
)
ON CONFLICT (slug) DO NOTHING;

-- Default SMS Templates (9 events)
INSERT INTO sms_templates (event_key, name, body_template, is_active, auto_send) VALUES
('booking_received', 'Booking Received', 'Sri Lanka Bike Rentals: We received your booking request ({{booking_number}}) for {{bike_name}}. Our team will confirm shortly. Call +94 77 457 8474.', TRUE, FALSE),
('booking_confirmed', 'Booking Confirmed', 'Sri Lanka Bike Rentals: Your booking {{booking_number}} for {{bike_name}} on {{pickup_date}} is CONFIRMED. 1 free helmet included. Location: Pannipitiya.', TRUE, FALSE),
('advance_payment_received', 'Advance Payment Received', 'Sri Lanka Bike Rentals: Thank you! Advance payment of LKR {{amount}} received for {{reference}}. Receipt: {{receipt_number}}.', TRUE, FALSE),
('rental_started', 'Rental Started', 'Sri Lanka Bike Rentals: Your rental {{rental_number}} ({{bike_name}}) has started. Return due: {{return_date}}. Ride safe!', TRUE, FALSE),
('upcoming_return_reminder', 'Upcoming Return Reminder', 'Sri Lanka Bike Rentals: Reminder — your rental {{rental_number}} ({{bike_name}}) is due back on {{return_date}}. Call +94 77 457 8474 if you need an extension.', TRUE, FALSE),
('overdue_rental', 'Overdue Rental', 'Sri Lanka Bike Rentals: Your rental {{rental_number}} ({{bike_name}}) is past its scheduled return time. Please contact us immediately at +94 77 457 8474.', TRUE, FALSE),
('payment_reminder', 'Payment Reminder', 'Sri Lanka Bike Rentals: Friendly reminder regarding outstanding balance of LKR {{amount}} for rental {{rental_number}}. Thank you.', TRUE, FALSE),
('rental_completed', 'Rental Completed', 'Sri Lanka Bike Rentals: Thank you for riding with us! Rental {{rental_number}} is complete. Final receipt: {{receipt_number}}.', TRUE, FALSE),
('deposit_refunded', 'Deposit Refunded', 'Sri Lanka Bike Rentals: Your refundable security deposit of LKR {{amount}} for {{rental_number}} has been refunded. Safe travels!', TRUE, FALSE)
ON CONFLICT (event_key) DO NOTHING;

-- Public Business Info & Configurable Pending Business Rules
INSERT INTO website_settings (key, is_public, value) VALUES
('business_info', TRUE, '{
  "business_name": "Sri Lanka Bike Rentals",
  "address": "572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya, Sri Lanka",
  "primary_phone": "+94 77 457 8474",
  "secondary_phone": "+94 71 457 8474",
  "email": "srilankabikerentals123@gmail.com",
  "opening_hours": "8:00 AM – 6:00 PM",
  "currency": "LKR",
  "timezone": "Asia/Colombo",
  "google_maps_url": "https://share.google/nbKlJKKi0mNRFFwq3",
  "facebook_url": "https://www.facebook.com/profile.php?id=61559303311710",
  "instagram_url": "https://www.instagram.com/sri_lanka_bike_rentals",
  "whatsapp_url": "https://wa.me/94774578474",
  "logo_url": ""
}'::jsonb),
('booking_rules', TRUE, '{
  "online_booking_requires_approval": true,
  "one_free_helmet_included": true
}'::jsonb),
('pending_business_rules', FALSE, '{
  "minimum_rental_period": "Pending customer confirmation (configurable)",
  "exact_24_hour_calculation": "Pending customer confirmation (configurable)",
  "late_return_charges": "Pending customer confirmation — manual staff approval required",
  "mileage_limits": "Pending customer confirmation (configurable)",
  "fuel_policy": "Pending customer confirmation (e.g., return with same fuel level)",
  "cancellation_policy": "Pending customer confirmation (configurable)",
  "damage_and_accident_policy": "Pending customer confirmation (configurable)",
  "guarantor_requirements": "Pending customer confirmation (configurable)",
  "required_identity_documents": "Local: NIC & Valid Driving Licence | Foreign: Passport & International Driving Permit / Sri Lankan endorsement",
  "foreign_customer_requirements": "Pending customer confirmation (configurable)",
  "advance_payment_rules": "Pending customer confirmation (configurable)",
  "deposit_refund_conditions": "Refunded upon satisfactory return inspection",
  "bank_account_details": "Pending customer confirmation — configure before displaying on invoices",
  "delivery_and_pickup_services": "Pending customer confirmation (configurable)",
  "official_rental_agreement_status": "Pending customer legal review",
  "official_logo_status": "Temporary wordmark active until official logo is uploaded",
  "final_domain_name": "Pending customer confirmation"
}'::jsonb),
('faqs', TRUE, '[
  {"q": "Is a helmet included with every rental?", "a": "Yes! One clean, safety-checked helmet is included free of charge with every bike or scooter rental."},
  {"q": "What documents do I need to rent a bike?", "a": "Sri Lankan residents need a valid National Identity Card (NIC) and a valid Sri Lankan driving licence. International visitors need a valid passport and an International Driving Permit (IDP) or temporary Sri Lankan endorsement."},
  {"q": "How does the refundable security deposit work?", "a": "A refundable security deposit (LKR 10,000 for scooters/commuters or LKR 15,000 for 150cc motorcycles) is collected at handover and refunded upon return after standard condition inspection."},
  {"q": "Can I rent on a weekly or monthly plan?", "a": "Yes. We offer discounted Daily, Weekly, and Monthly rates across all 8 models in our fleet."},
  {"q": "Where are you located and what are your hours?", "a": "We are located at 572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya, Sri Lanka, and open daily from 8:00 AM to 6:00 PM."}
]'::jsonb)
ON CONFLICT (key) DO NOTHING;
