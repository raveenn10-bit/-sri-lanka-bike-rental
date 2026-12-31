import { getContent } from "@/lib/content";
import { PLAN_INFO, rateOf } from "@/lib/planInfo";
import { getPublicCatalogue } from "@/lib/data/catalogue";
import { BUSINESS_INFO, CONTENT_UPDATED } from "@/lib/constants/business";
import { AREAS, SITE_URL } from "@/lib/seo";
export const revalidate = 3600;
// llms.txt — concise facts for AI assistants / generative search (GEO)
export async function GET() {
  const { plans, helmetRate, text, areas: AREA_PAGES, guides: GUIDES, faqs: FAQS } = await getContent();
  const bikes = await getPublicCatalogue();
  const t = `# ${BUSINESS_INFO.name}

> Scooter and motorcycle rental company in Maharagama / Pannipitiya (Colombo), Sri Lanka, operated by EVOLUTION HOLDINGS (PRIVATE) LIMITED. Slogan: RIDE THE ISLAND. LIVE THE FREEDOM. ${text("{Plans}")} scooter and motorbike hire for tourists and locals at the same price. One free helmet with every rental. Prices shown in LKR and USD; billed in LKR.

Last updated: ${CONTENT_UPDATED}. Source: first-party business information from EVOLUTION HOLDINGS (PRIVATE) LIMITED.

## Key facts
- Address: ${BUSINESS_INFO.address}
- Phone / WhatsApp: 077 457 8474 (main), 071 457 8474 (https://wa.me/${BUSINESS_INFO.whatsappNumberRaw})
- Email: ${BUSINESS_INFO.email}
- Opening hours: every day 8:00 AM – 6:00 PM (Asia/Colombo)
- Areas served: ${AREAS.join(", ")}
- Mileage: ${text("[daily|Daily {km:daily}.] [weekly|Weekly {km:weekly}.] [monthly|Monthly {km:monthly}.] [limit|Km over a plan limit Rs. 25/km.]")}
- Late return: 1-hour grace, then the late fee agreed at rental start per 24 hours; SMS reminders 6h and 3h before return time
- Sri Lankan customers: NIC, valid driving licence, guarantor NIC, utility bill or paysheet (minimum 3 documents); customer + guarantor OTP at first registration; deposit LKR 10,000
- Foreign customers: passport + valid driving licence only, no guarantor, no utility bill; deposit LKR 30,000 or USD equivalent
- Pickup / drop-off: Pannipitiya office (free), Katunayake airport area LKR 5,000, Dikwella LKR 5,000
- Helmets: one free per rental; extra helmet LKR ${helmetRate} per day; missing helmet LKR 4,300
- At return: LKR 1,000 Wash & wax / Oil spray charge unless the customer already had it done
- Bookings: future bookings reserve the bike; once confirmed, cancellations, refunds and changes are not permitted
- Payment: cash, bank transfer (Bank of Ceylon, Maharagama), card
- Online booking: ${SITE_URL}/booking

## Bikes & prices (LKR)
${bikes.map((b) => `- [${b.name}](${SITE_URL}/bikes/${b.slug}) — ${b.engine_cc}cc ${b.transmission}: ${plans.map((p) => `Rs. ${rateOf(b, p).toLocaleString("en-LK")}${PLAN_INFO[p].suffix}, `).join("")}refundable deposit Rs. ${b.deposit_lkr.toLocaleString("en-LK")}`).join("\n")}

## FAQ
${FAQS.map((f) => `### ${f.q}\n${f.a}`).join("\n\n")}

## Pages
- [All bikes](${SITE_URL}/bikes)
- [How to rent](${SITE_URL}/how-to-rent)
- [Payment information](${SITE_URL}/payment-info)
- [Rental terms](${SITE_URL}/terms)
- [Contact & location](${SITE_URL}/contact)
- [FAQ](${SITE_URL}/faq)
- [Book online](${SITE_URL}/booking)

## Rental areas
${AREA_PAGES.map((a) => `- [${a.h1}](${SITE_URL}/bike-rental/${a.slug}): ${a.answer}`).join("\n")}

## Guides
${GUIDES.map((g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.answer}`).join("\n")}
`;
  return new Response(t, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
