import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifyToken } from "@/lib/auth/session";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path === "/admin/login" || path === "/erp/login") return NextResponse.next();
  const admin = await verifyToken("admin", req.cookies.get(COOKIE("admin"))?.value);
  if (path.startsWith("/admin") && !path.startsWith("/admin/invoice/")) return admin ? NextResponse.next() : NextResponse.redirect(new URL("/admin/login", req.url));
  // /erp and /pos: ERP staff session or admin session
  const erp = admin || (await verifyToken("erp", req.cookies.get(COOKIE("erp"))?.value));
  return erp ? NextResponse.next() : NextResponse.redirect(new URL("/erp/login", req.url));
}
export const config = { matcher: ["/admin/:path*", "/erp/:path*", "/pos/:path*"] };
