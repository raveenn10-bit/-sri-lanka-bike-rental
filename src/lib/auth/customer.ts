import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "./session";
import { cfEnv } from "@/lib/cf";
export type PortalCustomer = { id: string; full_name: string; nic: string; phone: string; email: string | null; address: string | null };
export async function getCustomer(): Promise<PortalCustomer | null> {
  const id = await verifyToken("customer", (await cookies()).get(COOKIE("customer"))?.value);
  if (!id) return null;
  const { DB } = await cfEnv(); if (!DB) return null;
  return (await DB.prepare("SELECT id,full_name,nic,phone,email,address FROM customers WHERE id=?").bind(id).all<PortalCustomer>()).results[0] ?? null;
}
export const norm = (s: string) => String(s || "").toLowerCase().replace(/\(demo\)/g, "").replace(/[^a-z0-9඀-෿஀-௿ ]/g, " ").replace(/\s+/g, " ").trim();
