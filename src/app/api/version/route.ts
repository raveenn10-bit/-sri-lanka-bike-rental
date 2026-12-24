import { NextResponse } from "next/server";
export const dynamic = "force-dynamic";
// Lets open staff pages notice that a newer version has been deployed.
export function GET() { return NextResponse.json({ v: process.env.NEXT_PUBLIC_BUILD || "" }, { headers: { "Cache-Control": "no-store" } }); }
