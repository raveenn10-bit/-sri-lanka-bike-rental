import { NextResponse } from "next/server";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { getPlanSettings } from "@/lib/plans";

export const dynamic = "force-dynamic";

export async function GET() {
  const bikes = await getPublicCatalogue();
  const { plans, helmetRate, kms } = await getPlanSettings();
  return NextResponse.json({ bikes, plans, helmetRate, kms });
}
