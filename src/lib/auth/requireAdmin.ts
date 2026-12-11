import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "./session";
import { cfEnv } from "@/lib/cf";
import { adminCreds } from "./adminCreds";
export const SECTIONS = ["rentals", "pos", "customers", "finance", "fleet", "reports", "website", "sms"] as const;
export type Section = (typeof SECTIONS)[number];
export type Access = { role: "admin" | "staff"; user: string; perms: string[] };

export async function getAccess(): Promise<Access | null> {
  const c = await cookies();
  const admin = await verifyToken("admin", c.get(COOKIE("admin"))?.value);
  if (admin) return { role: "admin", user: admin, perms: [...SECTIONS] };
  const erp = await verifyToken("erp", c.get(COOKIE("erp"))?.value);
  if (!erp) return null;
  if (erp === (await adminCreds()).username) return { role: "admin", user: erp, perms: [...SECTIONS] };
  const { DB } = await cfEnv();
  const row = DB ? (await DB.prepare("SELECT permissions FROM staff WHERE username=? AND is_active=1").bind(erp).all<{ permissions: string }>()).results[0] : null;
  return row ? { role: "staff", user: erp, perms: (row.permissions || "").split(",").filter(Boolean) } : null;
}
export async function isAdmin() { return (await getAccess())?.role === "admin"; }
export async function staffRole() { return (await getAccess())?.role ?? null; }
export async function can(section: Section) { const a = await getAccess(); return !!a && (a.role === "admin" || a.perms.includes(section)); }
