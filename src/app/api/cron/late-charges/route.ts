import { NextResponse } from "next/server";
import { cfEnv, uid } from "@/lib/cf";
// Late fee: Rs.3,000 after 1h grace, +Rs.3,000 per further 24h. UNIQUE(rental_id,kind,seq) blocks duplicates.
export async function POST(req: Request) {
  const env = await cfEnv();
  if (!env.CRON_SECRET || req.headers.get("x-cron-secret") !== env.CRON_SECRET) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!env.DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const { results } = await env.DB.prepare(`SELECT id, due_at FROM rentals WHERE status='active' AND returned_at IS NULL`).all<{ id: string; due_at: string }>();
  let added = 0;
  for (const r of results) {
    const overH = (Date.now() - new Date(r.due_at).getTime()) / 3.6e6 - 1;
    if (overH < 0) continue;
    const seqs = Math.floor(overH / 24) + 1;
    for (let s = 1; s <= seqs; s++) {
      const res = await env.DB.prepare(`INSERT OR IGNORE INTO charges (id,rental_id,kind,seq,amount_lkr) VALUES (?,?,'late',?,3000)`).bind(uid(), r.id, s).run();
      added += res.meta.changes;
    }
  }
  return NextResponse.json({ ok: true, added });
}
