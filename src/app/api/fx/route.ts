import { NextResponse } from "next/server";
import { cfEnv } from "@/lib/cf";
import { getFx } from "@/lib/rental";
export async function GET() {
  const { DB } = await cfEnv();
  return NextResponse.json(await getFx(DB), { headers: { "Cache-Control": "public, max-age=3600" } });
}
