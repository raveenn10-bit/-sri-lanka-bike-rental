import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
// Customer ID / licence photos → PRIVATE_STORAGE. Only staff with Customers access can upload or view.
export async function POST(req: Request) {
  if (!(await can("customers")) && !(await can("pos"))) return NextResponse.json({ error: "No access" }, { status: 403 });
  const { PRIVATE_STORAGE } = await cfEnv(); if (!PRIVATE_STORAGE) return NextResponse.json({ error: "Storage not bound" }, { status: 503 });
  const f = (await req.formData()).get("file") as File | null;
  if (!f || !/^(image\/(png|jpe?g|webp|heic|heif)|application\/pdf)$/.test(f.type)) return NextResponse.json({ error: "Upload a photo (JPG/PNG/WebP) or PDF" }, { status: 400 });
  if (f.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Max 8 MB" }, { status: 400 });
  const key = `customer-docs/${uid()}.${f.type === "application/pdf" ? "pdf" : f.type.split("/")[1].replace("jpeg", "jpg")}`;
  await PRIVATE_STORAGE.put(key, await f.arrayBuffer(), { httpMetadata: { contentType: f.type } });
  return NextResponse.json({ key });
}
export async function GET(req: Request) {
  if (!(await can("customers")) && !(await can("pos"))) return new Response("Forbidden", { status: 403 });
  const key = new URL(req.url).searchParams.get("key") || "";
  if (!key.startsWith("customer-docs/") || key.includes("..")) return new Response("Bad key", { status: 400 });
  const { PRIVATE_STORAGE } = await cfEnv(); const o = await PRIVATE_STORAGE?.get(key);
  if (!o) return new Response("Not found", { status: 404 });
  return new Response(o.body, { headers: { "Content-Type": o.httpMetadata?.contentType || "application/octet-stream", "Cache-Control": "private, no-store" } });
}
