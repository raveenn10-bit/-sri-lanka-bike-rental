import { cfEnv } from "@/lib/cf";
import { checkCredentials, verifyPassword } from "./session";
/** Admin login: D1-stored username + PBKDF2 hash (set from the admin panel) override the default/env credentials. */
export async function adminCreds() {
  const { DB } = await cfEnv();
  const rows = DB ? (await DB.prepare("SELECT setting_key, value FROM settings WHERE setting_key IN ('admin.username','admin.password_hash')").all<{ setting_key: string; value: string }>().catch(() => ({ results: [] }))).results : [];
  const m = Object.fromEntries(rows.map((r) => [r.setting_key, r.value]));
  return { username: m["admin.username"] || process.env.PORTAL_ADMIN_USERNAME || "Admin", hash: m["admin.password_hash"] || null };
}
export async function checkAdminLogin(u: string, pw: string) {
  const c = await adminCreds();
  if (u !== c.username) return false;
  return c.hash ? verifyPassword(pw, c.hash) : checkCredentials(u, pw);
}
