import { NextResponse } from "next/server";
import { can, isAdmin } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { render, sendSms, smsSettings } from "@/lib/sms";

export async function GET() {
  if (!(await can("sms"))) return NextResponse.json({ error: "No SMS access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const s = await smsSettings(DB);
  const { results: templates } = await DB.prepare("SELECT * FROM sms_templates ORDER BY sort, name").all();
  const { results: logs } = await DB.prepare("SELECT * FROM sms_logs ORDER BY created_at DESC LIMIT 100").all();
  const counts = (await DB.prepare(`SELECT (SELECT COUNT(*) FROM customers) AS customers, (SELECT COUNT(*) FROM bookings WHERE status='active') AS active`).all()).results[0];
  return NextResponse.json({ settings: { ...s, token: s.token ? "••••" + s.token.slice(-4) : "" }, templates, logs, counts, admin: await isAdmin() });
}

export async function POST(req: Request) {
  if (!(await can("sms"))) return NextResponse.json({ error: "No SMS access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  if (b.action === "settings") {
    if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
    const set = (k: string, v: string) => DB.prepare("INSERT INTO settings (id,setting_key,value) VALUES (?,?,?) ON CONFLICT(setting_key) DO UPDATE SET value=excluded.value").bind(`sms.${k}`, `sms.${k}`, v);
    const st = [set("enabled", b.enabled ? "1" : "0"), set("sender", String(b.sender || "").slice(0, 11)), set("provider", "textlk")];
    if (b.token && !b.token.startsWith("••••")) st.push(set("token", b.token.trim()));
    await DB.batch(st); return NextResponse.json({ ok: true });
  }
  if (b.action === "template") {
    if (!b.id || !b.name || !b.body) return NextResponse.json({ error: "Name and message are required" }, { status: 400 });
    const id = String(b.id).toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 40);
    await DB.prepare("INSERT INTO sms_templates (id,name,body,auto_send,sort) VALUES (?,?,?,?,99) ON CONFLICT(id) DO UPDATE SET name=excluded.name, body=excluded.body, auto_send=excluded.auto_send")
      .bind(id, b.name.slice(0, 80), b.body.slice(0, 640), b.auto_send ? 1 : 0).run();
    return NextResponse.json({ ok: true });
  }
  if (b.action === "delete_template") { if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 }); await DB.prepare("DELETE FROM sms_templates WHERE id=?").bind(b.id).run(); return NextResponse.json({ ok: true }); }
  if (b.action === "send") {
    if (!b.message?.trim()) return NextResponse.json({ error: "Message is empty" }, { status: 400 });
    let list: { phone: string; name: string }[] = [];
    if (b.audience === "all") list = (await DB.prepare("SELECT phone, full_name AS name FROM customers WHERE phone IS NOT NULL").all<{ phone: string; name: string }>()).results;
    else if (b.audience === "active") list = (await DB.prepare("SELECT customer_phone AS phone, customer_name AS name FROM bookings WHERE status='active'").all<{ phone: string; name: string }>()).results;
    else list = String(b.phones || "").split(/[,\n]/).map((p) => ({ phone: p.trim(), name: b.name || "" })).filter((x) => x.phone);
    const seen = new Set<string>(); list = list.filter((x) => (seen.has(x.phone) ? false : (seen.add(x.phone), true))).slice(0, 500);
    if (!list.length) return NextResponse.json({ error: "No recipients" }, { status: 400 });
    const res: Record<string, number> = {};
    for (const r of list) { const s = await sendSms(DB, r.phone, render(b.message, { name: r.name?.replace(/\s*\(Demo\)/, "") || "Customer" }), b.template || "manual"); const k = s.split(":")[0]; res[k] = (res[k] || 0) + 1; }
    return NextResponse.json({ ok: true, result: res, total: list.length });
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
