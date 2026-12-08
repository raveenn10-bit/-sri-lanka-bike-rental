// Signed portal session (HMAC-SHA256, Web Crypto — works in middleware & routes)
export type Portal = "admin" | "erp";
export const COOKIE = (p: Portal) => `slbr_${p}_session`;
const MAX_AGE = 60 * 60 * 8;

function secret() {
  return process.env.PORTAL_SESSION_SECRET || "slbr-change-this-secret-in-vercel-env";
}
async function hmac(data: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function createToken(portal: Portal, user: string) {
  const payload = `${portal}.${user}.${Math.floor(Date.now() / 1000) + MAX_AGE}`;
  return `${payload}.${await hmac(payload)}`;
}
export async function verifyToken(portal: Portal, token?: string) {
  if (!token) return false;
  const i = token.lastIndexOf(".");
  const payload = token.slice(0, i);
  const [p, , exp] = payload.split(".");
  if (p !== portal || Number(exp) < Date.now() / 1000) return false;
  return (await hmac(payload)) === token.slice(i + 1);
}
export function checkCredentials(u: string, pw: string) {
  const U = process.env.PORTAL_ADMIN_USERNAME || "Admin";
  const P = process.env.PORTAL_ADMIN_PASSWORD || "Admin2026";
  return u === U && pw === P;
}
export const SESSION_MAX_AGE = MAX_AGE;
