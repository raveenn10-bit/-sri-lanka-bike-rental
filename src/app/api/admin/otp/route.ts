import { NextResponse } from "next/server";
import { getAccess, isAdmin } from "@/lib/auth/requireAdmin";
import { cfEnv } from "@/lib/cf";
import { otpRequired, sendOtp, verifyOtp } from "@/lib/otp";

export async function GET() {
  const a = await getAccess(); if (!a) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const { DB } = await cfEnv(); return NextResponse.json({ required: DB ? await otpRequired(DB) : false, can_skip: a.role === "admin" });
}
export async function POST(req: Request) {
  if (!(await getAccess())) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const { DB } = await cfEnv(); if (!DB) return NextResponse.json({ error: "Database not bound" }, { status: 503 });
  const b = (await req.json()) as Record<string, string>;
  try {
    if (b.action === "send") { const r = await sendOtp(DB, b.phone, b.purpose || "general"); return NextResponse.json({ ok: true, id: r.id, sms: r.status }); }
    if (b.action === "verify") { await verifyOtp(DB, b.id, b.code); return NextResponse.json({ ok: true }); }
    if (b.action === "setting") {
      if (!(await isAdmin())) return NextResponse.json({ error: "Admin only" }, { status: 403 });
      await DB.prepare("INSERT INTO settings (id,setting_key,value) VALUES ('otp.required','otp.required',?) ON CONFLICT(setting_key) DO UPDATE SET value=excluded.value").bind(b.required ? "1" : "0").run();
      return NextResponse.json({ ok: true });
    }
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
