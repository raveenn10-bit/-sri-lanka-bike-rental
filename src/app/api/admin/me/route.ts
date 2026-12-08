import { NextResponse } from "next/server";
import { getAccess } from "@/lib/auth/requireAdmin";
export async function GET() { const a = await getAccess(); return a ? NextResponse.json(a) : NextResponse.json({ error: "Unauthorised" }, { status: 401 }); }
