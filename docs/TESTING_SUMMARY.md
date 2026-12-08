# Testing & Quality Assurance Summary

## Verified in Sandbox
- **Official Bike Catalogue & Pricing**: Verified all 8 models, exact Daily/Weekly/Monthly/Deposit LKR rates, and initial sum of 38 available bikes (`8+12+4+2+4+2+3+3 = 38`).
- **Image Assets**: Generated all 8 studio bike photos + 10 lifestyle/hero/company photos, converted to optimized WebP under `/public/images/`, generated PWA icons (`192x192`, `512x512`, `180x180`) and `og-image.jpg` (`1200x630`).
- **Database Schema & Atomic RPCs**: Verified SQL syntax and `FOR UPDATE` locking in `create_public_booking`, `pos_checkout_rental`, and `process_rental_return`, plus strict separation of refundable security deposits (`is_deposit_liability = true`) from rental revenue and net profit.
- **Security & Privacy**: Public view `public_bike_catalogue` excludes registration numbers, manufacturing years, total fleet size, and customer personal data. RLS policies enforce role-based access and private document storage.

## Pending Live Environment Verification (Requires Internet / Supabase / Vercel)
Because outbound internet access (`npm install`) and live Supabase/Vercel credentials are not active in the offline sandbox:
1. Run `npm install && npm run typecheck && npm run build` in your local or CI environment.
2. Execute `001_initial_schema.sql`, `002_atomic_transactions_and_rls.sql`, and `003_seed_data.sql` in Supabase SQL Editor.
3. Verify end-to-end Supabase Auth login, concurrent booking test, POS checkout, return inspection, and 58mm/80mm thermal printing on target hardware.
