# Sri Lanka Bike Rentals — SEO, GEO & AEO Report

Prepared: 21 December 2026. Branch: `seo-enterprise` (not yet in production).
Production version before this work: Cloudflare Worker version `2258b7bb-8634-4a8a-a1c5-0c552b25f1a6` (rollback point).

## 1. Audit findings (before → after)

| Area | Before | After (branch) |
|---|---|---|
| Canonical host | `www.srilankabikerentals.lk` served the full site (duplicate content) | 301 to `https://srilankabikerentals.lk` (path and query kept) |
| HTTP | Not handled in the app | 301 to HTTPS (tested locally) |
| Private areas | Protected by login, but no `noindex` | `X-Robots-Tag: noindex, nofollow, noarchive` on `/admin`, `/erp`, `/pos`, `/customer`, private APIs. Login is still the real protection |
| Homepage title | "Bike Rental Colombo & Maharagama…" | "Sri Lanka Bike Rentals \| Scooter & Motorbike Hire in Colombo" |
| Homepage H1 | The tagline "RIDE THE ISLAND. LIVE THE FREEDOM." | "Sri Lanka Bike Rentals – Scooter & Motorcycle Hire in Colombo". The tagline is kept as the large visual headline |
| Business schema | Static list of 8 bikes in every page | Lean business entity sitewide, plus the live D1 catalogue (9 bikes) on the homepage under the same `@id` |
| Deposits | Per-model value in homepage table and booking estimate | Policy values everywhere: LKR 10,000 local / LKR 30,000 foreign |
| Documents | Old "guarantor for everyone / utility bill" text on homepage | Local vs foreign rules, matching the 20 Dec requirements |
| Expressway wording | Colombo page implied riding on the expressway | Corrected. The ban is now cited to Gazette No. 1717/14 (2011) |
| Sitemap dates | `new Date()` on every request | Real dates: content date, guide dates, each bike's `updated_at` |
| Starting price | "Rs. 2,000" in several places (already fixed on `main` 21 Dec) | LKR 2,500, matching the live catalogue |
| Guides | 4 | 9: first-time guide, cost comparison (live prices), return/fuel/mileage, Colombo commuting |
| Location pages | 9 | Same 9, plus directions block, hours, Maps link and WhatsApp CTA. Pannipitiya page covers Arawwala, so no duplicate doorway page |
| Analytics | None | GA4 loads only when `NEXT_PUBLIC_GA_ID` is set. Events: `phone_click`, `whatsapp_click`, `maps_click`, `view_bike`, `select_plan`, `booking_request`. No personal data is sent |
| SEO monitoring | None | Admin → Website → **SEO health**: coverage, issues, duplicates, publishing checklist. External tools show "Not connected" until linked |
| Sinhala | Keywords in meta only | Visible Sinhala section on the homepage |

## 2. Single source of truth
`src/lib/constants/business.ts` → `RENTAL_POLICY` (deposits, delivery LKR 5,000, missing helmet LKR 4,300, wash/oil LKR 1,000, hours) and `CONTENT_UPDATED`. Prices and availability come only from the D1 catalogue.

## 3. Files changed (23)
`next.config.ts`, `src/middleware.ts`, `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/llms.txt/route.ts`, `src/app/(public)/layout.tsx`, `src/app/(public)/page.tsx`, `src/app/(public)/bike-rental/[area]/page.tsx`, `src/app/(public)/guides/[slug]/page.tsx`, `src/app/api/admin/seo-health/route.ts` (new), `src/components/admin/AdminApp.tsx`, `src/components/admin/SeoHealth.tsx` (new), `src/components/public/Analytics.tsx` (new), `src/components/public/SinhalaInfo.tsx` (new), `src/components/public/BookingFormClient.tsx`, `src/components/public/HeroShowcase.tsx`, `src/components/public/HomeInteractive.tsx`, `src/components/public/SeoBlocks.tsx`, `src/lib/constants/business.ts`, `src/lib/pricing.ts`, `src/lib/seo-content.ts`, `src/lib/seo.tsx`, `src/lib/track.ts` (new).

No database migrations. No changes to booking, POS, ERP, auth, SMS/OTP, invoices or pricing calculations.

## 4. Keyword → page map
| Keyword | Page |
|---|---|
| Sri Lanka Bike Rentals, bike rental Sri Lanka, motorbike hire Sri Lanka | `/` |
| scooter / motorcycle rental Sri Lanka prices | `/bikes`, `/guides/daily-weekly-monthly-bike-rental-cost` |
| bike rental Maharagama / Pannipitiya / Kottawa / Nugegoda, motorbike rental Homagama, scooter rental Colombo | `/bike-rental/{area}` |
| airport motorcycle rental Sri Lanka | `/bike-rental/katunayake-airport` |
| Honda Dio / TVS Ntorq / Bajaj Pulsar / Yamaha FZ rental | `/bikes/{slug}` |
| monthly bike rental, long-term motorbike rental | `/guides/colombo-commuting-by-scooter`, cost guide |
| scooter rental for tourists, how to rent a motorcycle in Sri Lanka | `/guides/rent-scooter-sri-lanka-tourist`, `/guides/first-time-bike-rental-sri-lanka`, `/how-to-rent` |
| driving permit foreigners Sri Lanka | `/guides/driving-licence-foreigners-sri-lanka` |
| බයික් කුලියට, බයික් රෙන්ට් මහරගම, කොළඹ ස්කූටර් කුලියට, මාසික බයික් කුලියට | Homepage Sinhala section |

Search volumes were not measured. No keyword tool was connected.

## 5. Tests run
- TypeScript: pass. ESLint: pass. Production build: pass.
- Local server: `www.` and `http://` → 301 to the HTTPS main domain. `localhost` → 200. `/erp/login` → `X-Robots-Tag: noindex`. Homepage has exactly one H1. Sitemap has 37 URLs locally (8 fallback bikes; production will list the 9 live bikes). Guide price table renders.
- **Not run (needs your access or the live site):** Google Rich Results Test, Schema.org validator, PageSpeed / Core Web Vitals, logged-in booking / POS / ERP check on production. This session cannot reach those tools.

## 6. Needs manual access
1. **Cloudflare SSL mode:** confirm it's "Full" or "Full (strict)", not "Flexible", before deploying the HTTPS redirect. I couldn't read zone settings (blocked in this session).
2. **GA4:** create a GA4 property, then add `NEXT_PUBLIC_GA_ID` in Cloudflare → Worker → Settings → Build variables.
3. **Search Console / Bing Webmaster:** add as users and submit `https://srilankabikerentals.lk/sitemap.xml`.
4. **Catalogue data:** "Bajaj CT100 ES" and "Bajaj Ct 100" look like duplicates with different prices. The client should decide which one is correct.
5. **Business coordinates:** not added to schema until verified from the Google Business Profile.

## 7. Search Console steps (after deploy)
1. Sitemaps → submit `sitemap.xml`.
2. URL Inspection → Test live URL → Request indexing for `/`, `/bikes`, `/bike-rental`, `/guides`, and the four new guides.
3. Settings → robots.txt → Request recrawl.
4. Check Enhancements → Breadcrumbs / Product snippets after 3–7 days.

## 8. Google Business Profile checklist (needs owner approval for any live change)
- Name exactly "Sri Lanka Bike Rentals". Category "Motorcycle rental agency", secondary "Scooter rental service".
- Address: 572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya 10230. Phone 077 457 8474, secondary 071 457 8474. Hours every day 8:00 AM–6:00 PM. Website `https://srilankabikerentals.lk`.
- Service areas: Pannipitiya, Maharagama, Kottawa, Nugegoda, Homagama, Colombo, Battaramulla, Katunayake, Dikwella.
- Services: daily / weekly / monthly scooter and motorcycle rental, airport pickup (LKR 5,000), Dikwella drop-off (LKR 5,000).
- Photos: real fleet, office front, handover. No stock images.
- Reviews: send the review link by SMS or WhatsApp after each completed rental, and reply to every review. Never buy reviews or offer rewards for them.
- Reply templates:
  - Positive: "Thank you {name}! Glad the {bike} made your trip easy. Ride safe — Sri Lanka Bike Rentals."
  - Negative: "Thank you for the feedback, {name}. We're sorry about {issue}. Please call 077 457 8474 so we can make it right."

## 9. Off-page plan (white-hat)
Listings on Sri Lanka tourism directories and local business directories with the same name, address and phone. Partnerships with guest houses and villas in Colombo and the south coast (e.g. Dikwella / Hiriketiya) for referral links. Guest posts on travel blogs about riding routes. Official Facebook and Instagram linked from the site. No paid link farms, private blog networks or comment spam.

## 10. 30-day plan
- **Week 1:** Deploy, submit the sitemap, request indexing, set up GA4, verify the Business Profile details.
- **Week 2:** Start collecting reviews after every return. Add 10 real fleet and office photos to the Business Profile.
- **Week 3:** 5 directory listings, 2 hotel/villa partnerships. Check Search Console coverage and fix any errors.
- **Week 4:** Review queries in Search Console. Improve the 3 pages with the most impressions but low clicks (titles and descriptions). Write one new guide based on real customer questions.

## 11. Deploy and rollback
- **Deploy:** merge `seo-enterprise` into `main`. Cloudflare Workers Builds deploys automatically.
- **Check after deploy:** `/`, `/bikes`, a bike page, `/bike-rental/colombo`, a guide, `/sitemap.xml`, `/robots.txt`, the `www.` redirect, admin login, a POS test rental, and the invoice page.
- **Rollback:** Cloudflare → Workers → sri-lanka-bike-rental → Deployments → roll back to version `2258b7bb`. Or run `git revert` on the merge commit and push to `main`.
