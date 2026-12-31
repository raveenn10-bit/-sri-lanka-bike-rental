import { AREA_PAGES, GUIDES } from "@/lib/seo-content";
import { FAQS } from "@/lib/constants/business";
import { getPlanSettings } from "@/lib/plans";
import { planContent, planText } from "@/lib/planText";

/** Site content with the current plans and km allowances filled in (server only). */
export async function getContent() {
  const s = await getPlanSettings();
  return { ...s, areas: planContent(AREA_PAGES, s), guides: planContent(GUIDES, s), faqs: planContent([...FAQS] as { q: string; a: string }[], s), text: (t: string) => planText(t, s) };
}
