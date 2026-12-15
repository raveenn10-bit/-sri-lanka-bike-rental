import type { D1Database } from "@/lib/cf";
import { uid } from "@/lib/cf";

export const toIntl = (p: string) => { const d = String(p || "").replace(/\D/g, ""); return d.startsWith("94") ? d : d.startsWith("0") ? "94" + d.slice(1) : d.length === 9 ? "94" + d : d; };
export const render = (body: string, v: Record<string, unknown>) => body.replace(/\{(\w+)\}/g, (_, k) => (v[k] == null || v[k] === "" ? "" : String(v[k])));

export async function smsSettings(DB: D1Database) {
  const { results } = await DB.prepare("SELECT setting_key, value FROM settings WHERE setting_key LIKE 'sms.%'").all<{ setting_key: string; value: string }>();
  const s = Object.fromEntries(results.map((r) => [r.setting_key.slice(4), r.value])) as Record<string, string>;
  return { enabled: s.enabled === "1", provider: s.provider || "textlk", token: s.token || "", sender: s.sender || "", };
}

/** Send one SMS via Text.lk (or simulate when not configured). Always logs. */
export async function sendSms(DB: D1Database, phone: string, message: string, template = "manual") {
  const cfg = await smsSettings(DB);
  const to = toIntl(phone);
  let status = "simulated";
  if (!/^94\d{9}$/.test(to)) status = "invalid_number";
  else if (cfg.enabled && cfg.token && cfg.sender) {
    try {
      const r = await fetch("https://app.text.lk/api/v3/sms/send", { method: "POST", headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ recipient: to, sender_id: cfg.sender, type: "plain", message }) });
      const j = (await r.json().catch(() => ({}))) as { status?: string; message?: string };
      status = r.ok && j.status !== "error" ? "sent" : `failed: ${j.message ?? r.status}`.slice(0, 120);
    } catch (e) { status = `failed: ${(e as Error).message}`.slice(0, 120); }
  }
  await DB.prepare("INSERT INTO sms_logs (id,phone,template,message,status) VALUES (?,?,?,?,?)").bind(uid(), to, template, message, status).run();
  return status;
}

/** Fire an auto template (if auto_send is on). */
export async function autoSms(DB: D1Database, key: string, phone: string | null | undefined, vars: Record<string, unknown>) {
  if (!phone) return;
  const t = (await DB.prepare("SELECT body, auto_send FROM sms_templates WHERE id=?").bind(key).all<{ body: string; auto_send: number }>()).results[0];
  if (t?.auto_send) await sendSms(DB, phone, render(t.body, vars), key).catch(() => null);
}

/** When a rental's return time changes, let the 6h/3h reminders and late notices run again for the new time. */
export async function resetDueReminders(DB: D1Database, bookingId: string) {
  await DB.prepare("UPDATE bookings SET reminder_sent_at=NULL, late_notices_sent=0 WHERE id=?").bind(bookingId).run().catch(() => null);
  await DB.prepare("UPDATE bookings SET reminder3_sent_at=NULL WHERE id=?").bind(bookingId).run().catch(() => null);
}
