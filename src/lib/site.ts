import { BUSINESS_INFO } from "@/lib/constants/business";
import { cfEnv } from "@/lib/cf";
export type SiteInfo = { [K in keyof typeof BUSINESS_INFO]: (typeof BUSINESS_INFO)[K] extends string ? string : (typeof BUSINESS_INFO)[K] } & { heroImage?: string; logoUrl?: string; promoText?: string; bankAccount?: string };
// Admin-editable website fields (stored in D1 settings as site.<key>)
export const SITE_FIELDS: { key: string; label: string; long?: boolean; image?: boolean }[] = [
  { key: "heroImage", label: "Hero background image", image: true }, { key: "logoUrl", label: "Logo image", image: true },
  { key: "name", label: "Business name" }, { key: "tagline", label: "Tagline" }, { key: "heroHeadline", label: "Hero headline" },
  { key: "subTagline", label: "Hero sub-text", long: true }, { key: "locationShort", label: "Short location" }, { key: "address", label: "Full address", long: true },
  { key: "primaryPhone", label: "Primary phone" }, { key: "secondaryPhone", label: "Secondary phone" }, { key: "email", label: "Email" },
  { key: "openingHours", label: "Opening hours" }, { key: "whatsappNumberRaw", label: "WhatsApp number (94…)" }, { key: "googleMapsUrl", label: "Google Maps link" },
  { key: "facebookUrl", label: "Facebook link" }, { key: "instagramUrl", label: "Instagram link" },
  { key: "promoText", label: "Promotion / discount banner text (blank = hidden)", long: true },
  { key: "bankAccount", label: "Bank details line", long: true },
];
export async function getSite(): Promise<SiteInfo> {
  const info = { ...BUSINESS_INFO } as unknown as Record<string, unknown>;
  try {
    const { DB } = await cfEnv();
    if (DB) {
      const { results } = await DB.prepare("SELECT setting_key, value FROM settings WHERE setting_key LIKE 'site.%'").all<{ setting_key: string; value: string }>();
      for (const r of results) if (r.value) info[r.setting_key.slice(5)] = r.value;
      info.whatsappUrl = `https://wa.me/${String(info.whatsappNumberRaw).replace(/\D/g, "")}`;
    }
  } catch {}
  return info as SiteInfo;
}
