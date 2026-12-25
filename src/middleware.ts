import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifyToken } from "@/lib/auth/session";

const CANONICAL_HOST = "srilankabikerentals.lk";

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // One canonical origin: https://srilankabikerentals.lk (301 from www. and http://)
  const host = (req.headers.get("host") || "").toLowerCase();
  const proto = new URL(req.url).protocol.replace(":", "");
  if (host === `www.${CANONICAL_HOST}` || (host === CANONICAL_HOST && proto === "http")) {
    const url = new URL(req.nextUrl.pathname + req.nextUrl.search, `https://${CANONICAL_HOST}`);
    return NextResponse.redirect(url, 301);
  }
  if (!/^\/(admin|erp|pos)(\/|$)/.test(path)) return NextResponse.next();
  // Staff pages are never kept in a browser cache, so every load shows the current version.
  const page = () => { const r = NextResponse.next(); r.headers.set("Cache-Control", "private, no-store"); return r; };
  // One staff address: /admin. Old /erp links, bookmarks and open pages move there.
  if (/^\/erp(\/|$)/.test(path)) return NextResponse.redirect(new URL((path === "/erp/login" ? "/admin/login" : "/admin") + req.nextUrl.search, req.url));
  if (path === "/admin/login") return page();
  const admin = await verifyToken("admin", req.cookies.get(COOKIE("admin"))?.value);
  // Admin or staff session. What each person sees and can do is decided by their permissions in every API.
  const staff = admin || (await verifyToken("erp", req.cookies.get(COOKIE("erp"))?.value));
  return staff ? page() : NextResponse.redirect(new URL("/admin/login", req.url));
}
// Runs on pages (not static files / images) so host redirects apply site-wide; auth logic above is unchanged.
export const config = { matcher: ["/((?!_next/static|_next/image|images/|icons/|favicon.ico|sw.js|manifest.json).*)"] };
