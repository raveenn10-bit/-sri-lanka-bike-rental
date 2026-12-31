"use client";
import { useEffect, useState } from "react";
import { DEFAULT_HELMET_RATE, DEFAULT_KMS, type PlanKms } from "@/lib/planInfo";

/** Current extra-helmet price and the plans shown on the website (staff screens). */
export function usePlanInfo() {
  const [v, setV] = useState<{ helmetRate: number; plans: string[]; kms: PlanKms }>({ helmetRate: DEFAULT_HELMET_RATE, plans: ["daily", "weekly", "monthly"], kms: DEFAULT_KMS });
  useEffect(() => { fetch("/api/catalogue", { cache: "no-store" }).then((r) => r.json()).then((d) => d.plans && setV({ helmetRate: d.helmetRate, plans: d.plans, kms: d.kms ?? DEFAULT_KMS })).catch(() => null); }, []);
  return v;
}
