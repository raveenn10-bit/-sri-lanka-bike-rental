# Setup & Deployment Guide — Sri Lanka Bike Rentals

Engineered by **Harsh Apex Digital Solutions** (https://harshapex.com.lk | +94 77 066 3154)

## 1. Prerequisites
- Node.js 18.20+ or 20 LTS
- A free-tier [Supabase](https://supabase.com) project
- A [GitHub](https://github.com) repository & [Vercel](https://vercel.com) account

## 2. Local Development Setup
```bash
npm install
cp .env.example .env.local
```
Fill in `.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `NEXT_PUBLIC_SITE_URL=http://localhost:3000`

## 3. Supabase Database & Storage Setup
Run the three SQL migrations in order inside **Supabase Dashboard → SQL Editor** (or via Supabase CLI `supabase db push`):
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_atomic_transactions_and_rls.sql`
3. `supabase/migrations/003_seed_data.sql`

### Create the First Owner Staff User
1. Create a user in **Supabase Dashboard → Authentication → Users**.
2. Copy their `user_id` (UUID) and run:
```sql
INSERT INTO staff_profiles (id, full_name, email, role, is_active)
VALUES ('<USER_UUID>', 'Owner Name', 'owner@example.com', 'owner', true);
```

## 4. Database Backup & Restore
- **Automated**: Enable Supabase daily point-in-time/scheduled backups.
- **Manual Export**:
```bash
pg_dump "$SUPABASE_DB_URL" --format=custom --file=slbr_backup_$(date +%Y%m%d).dump
```
- **Restore**:
```bash
pg_restore --dbname="$SUPABASE_DB_URL" --clean --if-exists slbr_backup_YYYYMMDD.dump
```

## 5. GitHub & Vercel Deployment
1. Push this directory to your GitHub repository (`git init && git add . && git commit -m "Initial production release"`).
2. Import the repository in **Vercel → Add New Project**.
3. Add all environment variables from `.env.example` to Vercel Project Settings.
4. Deploy! Update `NEXT_PUBLIC_SITE_URL` once the custom domain is connected.
