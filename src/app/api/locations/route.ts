import { NextResponse } from "next/server";
import { cfEnv } from "@/lib/cf";
import { getLocations } from "@/lib/rental";
export async function GET() {
  const { DB } = await cfEnv();
  return NextResponse.json({ locations: DB ? await getLocations(DB) : [] });
}
