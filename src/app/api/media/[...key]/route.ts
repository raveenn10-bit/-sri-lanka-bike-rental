import { cfEnv } from "@/lib/cf";
// Public images served from the private PUBLIC_MEDIA bucket through the Worker.
export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (key.includes("..")) return new Response("Bad key", { status: 400 });
  const { PUBLIC_MEDIA } = await cfEnv();
  const obj = await PUBLIC_MEDIA?.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, { headers: { "Content-Type": obj.httpMetadata?.contentType || "application/octet-stream", "Cache-Control": "public, max-age=86400" } });
}
