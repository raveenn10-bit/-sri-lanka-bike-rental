import type { D1Database } from "@/lib/cf";
import { normPlate } from "@/lib/rental";

// One source of truth for money in / money out (Sri Lanka days). Finance and the Daily report both use it,
// and every total is added up from the same lines that are shown, so totals and details always match.
export type Income = { date: string; at: string; type: "Rental" | "Parts"; kind: string; plate: string; bike: string; customer: string; ref: string; method: string; amount: number };
export type Cost = { date: string; type: "Parts" | "Garage" | "Expense"; plate: string; what: string; amount: number };
export type LedgerDay = { date: string; rentals: number; parts_sales: number; income: number; parts: number; garage: number; expenses: number; cost: number; net: number };

const SL = (c: string) => `date(datetime(${c}, '+330 minutes'))`;
const KIND: Record<string, string> = { advance: "Advance (rental start)", balance: "Final payment (return)", partial: "Part payment / extension", refund: "Refund / correction" };
export const slToday = () => new Date(Date.now() + 330 * 60e3).toISOString().slice(0, 10);
export const isDay = (v: string | null): v is string => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z"));
export const addDays = (d: string, n: number) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);

type Line = { name: string; qty: number; total: number };
const parse = (s: unknown): Line[] => { try { const v = JSON.parse(String(s || "[]")); return Array.isArray(v) ? v : []; } catch { return []; } };

export async function getLedger(DB: D1Database, from: string, to: string) {
  const expDay = `COALESCE(NULLIF(substr(expense_date,1,10),''), ${SL("created_at")})`, jobDay = `COALESCE(NULLIF(substr(job_date,1,10),''), ${SL("created_at")})`;
  const all = <T,>(q: string) => DB.prepare(q).bind(from, to).all<T>().then((r) => r.results);
  const [pay, sales, exp, jobs] = await Promise.all([
    all<Record<string, string | number | null>>(`SELECT ${SL("p.created_at")} AS day, p.created_at, p.amount_lkr, p.method, p.kind, p.reference, b.booking_number, b.unit_plate, b.customer_name, m.name AS bike
      FROM payments p LEFT JOIN bookings b ON b.id=p.booking_id LEFT JOIN bike_models m ON m.id=b.model_id
      WHERE p.status='confirmed' AND COALESCE(p.kind,'')<>'deposit' AND ${SL("p.created_at")} BETWEEN ? AND ? ORDER BY p.created_at`),
    all<Record<string, string | number | null>>(`SELECT ${SL("created_at")} AS day, created_at, total_lkr, cost_lkr, method, sale_no, customer_name, items FROM part_sales WHERE ${SL("created_at")} BETWEEN ? AND ? ORDER BY created_at`),
    all<Record<string, string | number | null>>(`SELECT ${expDay} AS day, category, description, amount_lkr, status FROM expenses WHERE COALESCE(status,'pending')<>'rejected' AND ${expDay} BETWEEN ? AND ? ORDER BY day, created_at`),
    all<Record<string, string | number | null>>(`SELECT ${jobDay} AS day, bike, work, garage, parts_cost_lkr, labour_lkr, parts_used FROM job_cards WHERE ${jobDay} BETWEEN ? AND ? ORDER BY day, created_at`),
  ]);
  const s = (v: unknown) => String(v ?? ""), n = (v: unknown) => Number(v) || 0;
  const income: Income[] = [
    ...pay.map((r) => ({ date: s(r.day), at: s(r.created_at), type: "Rental" as const, kind: KIND[s(r.kind)] || s(r.kind) || "Payment", plate: r.unit_plate ? normPlate(s(r.unit_plate)) : "", bike: s(r.bike), customer: s(r.customer_name), ref: s(r.booking_number || r.reference), method: s(r.method) || "cash", amount: r.kind === "refund" ? -n(r.amount_lkr) : n(r.amount_lkr) })),
    ...sales.map((r) => ({ date: s(r.day), at: s(r.created_at), type: "Parts" as const, kind: "Parts sale", plate: "", bike: parse(r.items).map((i) => `${i.name} ×${i.qty}`).join(", "), customer: s(r.customer_name) || "Walk-in", ref: s(r.sale_no), method: s(r.method) || "cash", amount: n(r.total_lkr) })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const costs: Cost[] = [], pending: Cost[] = [];
  for (const j of jobs) {
    const plate = j.bike ? normPlate(s(j.bike)) : "";
    if (n(j.parts_cost_lkr)) costs.push({ date: s(j.day), type: "Parts", plate, what: parse(j.parts_used).map((l) => `${l.name} ×${l.qty}`).join(", ") || s(j.work) || "Parts", amount: n(j.parts_cost_lkr) });
    if (n(j.labour_lkr)) costs.push({ date: s(j.day), type: "Garage", plate, what: [s(j.garage), s(j.work)].filter(Boolean).join(" — ") || "Garage / labour", amount: n(j.labour_lkr) });
  }
  for (const r of sales) if (n(r.cost_lkr)) costs.push({ date: s(r.day), type: "Parts", plate: "", what: `Cost of parts sale ${s(r.sale_no)}`, amount: n(r.cost_lkr) });
  for (const e of exp) (e.status === "approved" ? costs : pending).push({ date: s(e.day), type: "Expense", plate: "", what: [s(e.category), s(e.description)].filter(Boolean).join(" — ") || "Expense", amount: n(e.amount_lkr) });
  costs.sort((a, b) => a.date.localeCompare(b.date));

  const days: LedgerDay[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push({ date: d, rentals: 0, parts_sales: 0, income: 0, parts: 0, garage: 0, expenses: 0, cost: 0, net: 0 });
  const by = new Map(days.map((d) => [d.date, d]));
  for (const i of income) { const d = by.get(i.date); if (!d) continue; d[i.type === "Rental" ? "rentals" : "parts_sales"] += i.amount; d.income += i.amount; d.net += i.amount; }
  for (const c of costs) { const d = by.get(c.date); if (!d) continue; d[c.type === "Parts" ? "parts" : c.type === "Garage" ? "garage" : "expenses"] += c.amount; d.cost += c.amount; d.net -= c.amount; }
  return { days, income, costs, pending };
}
