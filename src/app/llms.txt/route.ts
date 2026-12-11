import { getPublicCatalogue } from "@/lib/data/catalogue";
import { BUSINESS_INFO, FAQS } from "@/lib/constants/business";
import { AREAS, SITE_URL } from "@/lib/seo";
export const revalidate = 3600;
// llms.txt — concise facts for AI assistants / generative search (GEO)
export async function GET() {
  const bikes = await getPublicCatalogue();
  const t = `# ${BUSINESS_INFO.name}

> Scooter and motorcycle rental company in Maharagama / Pannipitiya (Colombo), Sri Lanka, operated by EVOLUTION HOLDINGS (PRIVATE) LIMITED. Daily, weekly and monthly bike hire for tourists and locals. One free helmet with every rental.

## Key facts
- Address: ${BUSINESS_INFO.address}
- Phone / WhatsApp: 077 457 8474, 071 457 8474 (https://wa.me/${BUSINESS_INFO.whatsappNumberRaw})
- Email: ${BUSINESS_INFO.email}
- Opening hours: every day 8:00 AM – 6:00 PM (Asia/Colombo)
- Areas served: ${AREAS.join(", ")}
- Mileage allowance: 100 km/day, 700 km/week, 3,000 km/month; extra km Rs. 25/km
- Late return: 1-hour grace, then Rs. 3,000 per 24 hours
- Documents: NIC or passport, valid driving licence, utility bill, guarantor
- Payment: cash, bank transfer (Bank of Ceylon, Maharagama), card
- Online booking: ${SITE_URL}/booking

## Bikes & prices (LKR)
${bikes.map((b) => `- [${b.name}](${SITE_URL}/bikes/${b.slug}) — ${b.engine_cc}cc ${b.transmission}: Rs. ${b.daily_rate_lkr.toLocaleString("en-LK")}/day, Rs. ${b.weekly_rate_lkr.toLocaleString("en-LK")}/week, Rs. ${b.monthly_rate_lkr.toLocaleString("en-LK")}/month, refundable deposit Rs. ${b.deposit_lkr.toLocaleString("en-LK")}`).join("\n")}

## FAQ
${FAQS.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## Pages
- [All bikes](${SITE_URL}/bikes)
- [How to rent](${SITE_URL}/how-to-rent)
- [Payment information](${SITE_URL}/payment-info)
- [Rental terms](${SITE_URL}/terms)
- [Contact & location](${SITE_URL}/contact)
`;
  return new Response(t, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
