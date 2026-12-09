// Signed portal session (HMAC-SHA256, Web Crypto — works in middleware & routes)
export type Portal = "admin" | "erp" | "customer";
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
/** Returns the username when valid, otherwise false. */
export async function verifyToken(portal: Portal, token?: string): Promise<string | false> {
  if (!token) return false;
  const i = token.lastIndexOf(".");
  const payload = token.slice(0, i);
  const [p, user, exp] = payload.split(".");
  if (p !== portal || Number(exp) < Date.now() / 1000) return false;
  return (await hmac(payload)) === token.slice(i + 1) ? user : false;
}
export function checkCredentials(u: string, pw: string) {
  const U = process.env.PORTAL_ADMIN_USERNAME || "Admin";
  const P = process.env.PORTAL_ADMIN_PASSWORD || "Admin2026";
  return u === U && pw === P;
}
export const SESSION_MAX_AGE = MAX_AGE;

// PBKDF2-SHA256 password hashing (never store plain text)
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function derive(pw: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: 100000 }, key, 256));
}
export async function hashPassword(pw: string) { const salt = crypto.getRandomValues(new Uint8Array(16)); return `pbkdf2$${b64(salt)}$${b64(await derive(pw, salt))}`; }
export async function verifyPassword(pw: string, stored?: string | null) {
  if (!stored) return false; const [, salt, hash] = stored.split("$"); if (!salt || !hash) return false;
  const a = await derive(pw, unb64(salt)), b = unb64(hash); let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a[i] ^ (b[i] ?? 0); return d === 0;
}
