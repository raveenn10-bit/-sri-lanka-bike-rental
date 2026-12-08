import { NextResponse } from "next/server";
import { can } from "@/lib/auth/requireAdmin";
import { cfEnv, uid } from "@/lib/cf";
// Upload website images to the private PUBLIC_MEDIA bucket; served via /api/media/<key>.
export async function POST(req: Request) {
  if (!(await can("website")) && !(await can("fleet"))) return NextResponse.json({ error: "No access" }, { status: 403 });
  const { PUBLIC_MEDIA } = await cfEnv(); if (!PUBLIC_MEDIA) return NextResponse.json({ error: "Storage not bound" }, { status: 503 });
  const f = (await req.formData()).get("file") as File | null;
  if (!f || !/^image\/(png|jpe?g|webp|avif|gif|svg\+xml)$/.test(f.type)) return NextResponse.json({ error: "Upload a PNG, JPG or WebP image" }, { status: 400 });
  if (f.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Max 5 MB" }, { status: 400 });
  const key = `site/${uid()}.${f.type.split("/")[1].replace("+xml", "").replace("jpeg", "jpg")}`;
  await PUBLIC_MEDIA.put(key, await f.arrayBuffer(), { httpMetadata: { contentType: f.type } });
  return NextResponse.json({ url: `/api/media/${key}` });
}
