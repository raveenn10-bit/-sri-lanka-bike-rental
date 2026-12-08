import { NextResponse } from "next/server";
import { getPublicCatalogue } from "@/lib/data/catalogue";

export async function GET() {
  const bikes = await getPublicCatalogue();
  return NextResponse.json({ bikes });
}
