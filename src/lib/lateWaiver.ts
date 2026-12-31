import type { D1Database } from "@/lib/cf";

// Admin can remove a booking's late fee (breakdown etc.). One-time, idempotent column setup — safe to run every time.
export const ensureLateWaiverColumn = (DB: D1Database) => DB.prepare("ALTER TABLE bookings ADD COLUMN late_waived INTEGER NOT NULL DEFAULT 0").run().catch(() => null);
