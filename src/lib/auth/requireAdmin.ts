import { cookies } from "next/headers";
import { COOKIE, verifyToken } from "./session";
export async function isAdmin() { return verifyToken("admin", (await cookies()).get(COOKIE("admin"))?.value); }
/** "admin" | "staff" (ERP portal) | null */
export async function staffRole() {
  const c = await cookies();
  if (await verifyToken("admin", c.get(COOKIE("admin"))?.value)) return "admin" as const;
  if (await verifyToken("erp", c.get(COOKIE("erp"))?.value)) return "staff" as const;
  return null;
}
