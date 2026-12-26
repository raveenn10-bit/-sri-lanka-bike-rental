import type { D1Database } from "@/lib/cf";
import { uid } from "@/lib/cf";
import { render, sendSms, toIntl } from "@/lib/sms";

const sha = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
export async function otpRequired(DB: D1Database) {
  const r = (await DB.prepare("SELECT value FROM settings WHERE setting_key='otp.required'").all<{ value: string }>()).results[0];
  return r?.value !== "0";
}
export async function sendOtp(DB: D1Database, phone: string, purpose: string) {
  const to = toIntl(phone);
  if (!/^94\d{9}$/.test(to)) throw new Error("Enter a valid Sri Lankan mobile number");
  const recent = (await DB.prepare("SELECT COUNT(*) n FROM otp_codes WHERE phone=? AND created_at > datetime('now','-10 minutes')").bind(to).all<{ n: number }>()).results[0]?.n ?? 0;
  // Staff may need several for one customer (registration, resend, rental start); the public website stays at 3
  if (recent >= (purpose === "web_booking" ? 3 : 6)) throw new Error("Too many codes sent to this number. Wait 10 minutes.");
  const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
  const id = uid();
  await DB.prepare("INSERT INTO otp_codes (id,phone,purpose,code_hash,expires_at) VALUES (?,?,?,?,datetime('now','+10 minutes'))").bind(id, to, purpose, await sha(id + code)).run();
  const t = (await DB.prepare("SELECT body FROM sms_templates WHERE id='otp'").all<{ body: string }>()).results[0];
  const status = await sendSms(DB, to, render(t?.body || "Your SLB Rentals code is {code}", { code }), "otp");
  return { id, status };
}
export async function verifyOtp(DB: D1Database, id: string, code: string) {
  const r = (await DB.prepare("SELECT * FROM otp_codes WHERE id=? AND expires_at > datetime('now')").bind(id).all<{ code_hash: string; attempts: number; verified: number }>()).results[0];
  if (!r) throw new Error("Code expired — send a new one");
  if (r.attempts >= 5) throw new Error("Too many wrong attempts — send a new code");
  if ((await sha(id + String(code).trim())) !== r.code_hash) { await DB.prepare("UPDATE otp_codes SET attempts=attempts+1 WHERE id=?").bind(id).run(); throw new Error("Wrong code"); }
  await DB.prepare("UPDATE otp_codes SET verified=1 WHERE id=?").bind(id).run();
  return true;
}
/** Sent instead of an OTP id when the Admin chooses to continue without a code. Only an admin session may use it. */
export const ADMIN_SKIP = "admin-skip";
/** Same gate as consumeOtp, but the Admin (never staff) may skip it. Callers write the skip to the audit log. */
export async function otpGate(DB: D1Database, id: string | undefined, phone: string | null | undefined, acc: { role: string } | null | undefined) {
  if (id !== ADMIN_SKIP) return consumeOtp(DB, id, phone);
  return acc?.role === "admin" ? null : "Only the Admin can continue without OTP verification";
}
/** Server-side gate: OTP must be verified, unused, recent and for this phone. Marks it used. */
export async function consumeOtp(DB: D1Database, id: string | undefined, phone: string | null | undefined) {
  if (!(await otpRequired(DB))) return null;
  if (!id) return "OTP verification is required — send a code to the customer's phone";
  const r = (await DB.prepare("SELECT phone FROM otp_codes WHERE id=? AND verified=1 AND used=0 AND created_at > datetime('now','-30 minutes')").bind(id).all<{ phone: string }>()).results[0];
  if (!r || r.phone !== toIntl(String(phone || ""))) return "OTP not verified for this phone number";
  await DB.prepare("UPDATE otp_codes SET used=1 WHERE id=?").bind(id).run();
  return null;
}
