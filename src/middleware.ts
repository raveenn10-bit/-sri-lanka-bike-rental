import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifyToken, type Portal } from "@/lib/auth/session";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const portal: Portal = path.startsWith("/erp") || path.startsWith("/pos") ? "erp" : "admin";
  if (path === `/${portal}/login`) return NextResponse.next();
  const ok = await verifyToken(portal, req.cookies.get(COOKIE(portal))?.value);
  if (!ok) return NextResponse.redirect(new URL(`/${portal}/login`, req.url));
  return NextResponse.next();
}
export const config = { matcher: ["/admin/:path*", "/erp/:path*", "/pos/:path*"] };
