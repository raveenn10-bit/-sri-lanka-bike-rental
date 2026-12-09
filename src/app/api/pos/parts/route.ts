import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";

export async function GET() {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const { results } = await DB.prepare("SELECT id,sku,name,qty,sell_price_lkr,unit_cost_lkr FROM spare_parts ORDER BY name").all();
  return NextResponse.json({ parts: results });
}
// Parts sale with item-wise discounts. Stock is deducted atomically (CHECK qty>=0 rolls back the whole batch).
export async function POST(req: Request) {
  if (!(await can("pos"))) return NextResponse.json({ error: "No POS access" }, { status: 403 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as { items: { id: string; qty: number; discount: number }[]; customer_name?: string; customer_phone?: string; method?: string; idempotency_key?: string };
  if (!b.items?.length) return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  const ids = b.items.map((i) => i.id);
  const { results: parts } = await DB.prepare(`SELECT id,name,qty,sell_price_lkr,unit_cost_lkr FROM spare_parts WHERE id IN (${ids.map(() => "?").join(",")})`).bind(...ids).all<{ id: string; name: string; qty: number; sell_price_lkr: number; unit_cost_lkr: number }>();
  const lines = [];
  for (const it of b.items) {
    const p = parts.find((x) => x.id === it.id); const qty = Math.max(1, Math.round(Number(it.qty) || 1));
    if (!p) return NextResponse.json({ error: "Part not found" }, { status: 400 });
    if (p.qty < qty) return NextResponse.json({ error: `Only ${p.qty} × ${p.name} in stock` }, { status: 409 });
    const gross = p.sell_price_lkr * qty; const disc = Math.min(gross, Math.max(0, Math.round(Number(it.discount) || 0)));
    lines.push({ id: p.id, name: p.name, qty, price: p.sell_price_lkr, discount: disc, amount: gross - disc, cost: (p.unit_cost_lkr || 0) * qty });
  }
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0), discount = lines.reduce((s, l) => s + l.discount, 0), cost = lines.reduce((s, l) => s + l.cost, 0);
  const id = uid(), sale_no = `PS-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${id.slice(0, 5).toUpperCase()}`;
  try {
    await DB.batch([
      ...lines.map((l) => DB.prepare("UPDATE spare_parts SET qty=qty-?, sold_qty=sold_qty+? WHERE id=?").bind(l.qty, l.qty, l.id)),
      DB.prepare("INSERT INTO part_sales (id,sale_no,customer_name,customer_phone,items,subtotal_lkr,discount_lkr,total_lkr,cost_lkr,method,idempotency_key) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
        .bind(id, sale_no, b.customer_name || null, b.customer_phone || null, JSON.stringify(lines), subtotal, discount, subtotal - discount, cost, b.method || "cash", b.idempotency_key || null),
    ]);
  } catch (e) { return NextResponse.json({ error: String(e).includes("idempotency") ? "This sale was already saved" : "Stock changed — please refresh and try again" }, { status: 409 }); }
  return NextResponse.json({ ok: true, sale_no, subtotal, discount, total: subtotal - discount, profit: subtotal - discount - cost, lines }, { status: 201 });
}
