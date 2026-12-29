import { NextResponse } from "next/server";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { getDailyPlan } from "@/lib/dailyPlan";

export const dynamic = "force-dynamic";

export async function GET() {
  const bikes = await getPublicCatalogue();
  return NextResponse.json({ bikes, dailyOff: (await getDailyPlan()).off });
}
