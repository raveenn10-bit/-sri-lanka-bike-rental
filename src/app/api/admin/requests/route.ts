import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
export async function GET() {
  if (!(await can("customers"))) return NextResponse.json({ error: "No access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  return NextResponse.json({ requests: (await DB.prepare("SELECT * FROM customer_requests ORDER BY status='new' DESC, created_at DESC LIMIT 200").all()).results });
}
// approve → creates the customer (can then sign in with name + NIC); reject → marks rejected
export async function POST(req: Request) {
  if (!(await can("customers"))) return NextResponse.json({ error: "No access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  const r = (await DB.prepare("SELECT * FROM customer_requests WHERE id=?").bind(b.id).all<Record<string, string>>()).results[0];
  if (!r) return NextResponse.json({ error: "Request not found" }, { status: 404 });
  if (b.action === "approve") {
    const nic = (b.nic || r.nic || "").trim().toUpperCase();
    if (!nic) return NextResponse.json({ error: "Enter the customer's NIC to approve" }, { status: 400 });
    try { await DB.prepare("INSERT INTO customers (id,full_name,nic,phone,whatsapp,email) VALUES (?,?,?,?,?,?)").bind(uid(), r.full_name, nic, r.phone, r.phone, r.email || null).run(); }
    catch { return NextResponse.json({ error: "A customer with this NIC already exists — they can already sign in" }, { status: 409 }); }
  }
  await DB.prepare("UPDATE customer_requests SET status=? WHERE id=?").bind(b.action === "approve" ? "approved" : "rejected", b.id).run();
  return NextResponse.json({ ok: true });
}
