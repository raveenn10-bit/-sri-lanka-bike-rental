import { BUSINESS_INFO, FAQS } from "@/lib/constants/business";
import type { PublicBikeModel } from "@/types/database";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://srilankabikerentals.lk";
export const AREAS = ["Maharagama", "Pannipitiya", "Arawwala", "Kottawa", "Nugegoda", "Homagama", "Boralesgamuwa", "Battaramulla", "Colombo", "Dehiwala", "Mount Lavinia", "Bandaranaike International Airport (pickup on request)"];

export function businessJsonLd(bikes: PublicBikeModel[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["AutoRental", "LocalBusiness"],
        "@id": `${SITE_URL}/#business`,
        name: BUSINESS_INFO.name,
        legalName: "EVOLUTION HOLDINGS (PRIVATE) LIMITED",
        alternateName: ["SLB Rentals", "Sri Lanka Bike Rental", "Bike Rentals Maharagama"],
        slogan: BUSINESS_INFO.tagline,
        description: "Scooter and motorcycle rental in Maharagama / Pannipitiya, Colombo, Sri Lanka. Daily, weekly and monthly bike hire for tourists and locals with a free helmet.",
        url: SITE_URL, logo: `${SITE_URL}/images/logo-dark.png`, image: `${SITE_URL}/images/og-image.jpg`,
        telephone: "+94774578474", email: BUSINESS_INFO.email,
        address: { "@type": "PostalAddress", streetAddress: "572/4, Subhasadhaka Mawatha, Arawwala", addressLocality: "Pannipitiya", addressRegion: "Western Province", postalCode: "10230", addressCountry: "LK" },
        hasMap: BUSINESS_INFO.googleMapsUrl,
        openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "08:00", closes: "18:00" }],
        priceRange: "LKR 2,000 – 50,000", currenciesAccepted: "LKR", paymentAccepted: "Cash, Bank transfer, Card",
        areaServed: AREAS.map((a) => ({ "@type": "Place", name: `${a}, Sri Lanka` })),
        sameAs: [BUSINESS_INFO.facebookUrl, BUSINESS_INFO.instagramUrl, `https://wa.me/${BUSINESS_INFO.whatsappNumberRaw}`],
        hasOfferCatalog: { "@type": "OfferCatalog", name: "Scooter & motorcycle rentals", itemListElement: bikes.map((b) => ({
          "@type": "Offer", url: `${SITE_URL}/bikes/${b.slug}`, priceCurrency: "LKR", price: b.daily_rate_lkr,
          priceSpecification: { "@type": "UnitPriceSpecification", price: b.daily_rate_lkr, priceCurrency: "LKR", unitText: "DAY" },
          itemOffered: { "@type": "Product", name: `${b.name} rental`, category: b.category } })) },
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: BUSINESS_INFO.name, publisher: { "@id": `${SITE_URL}/#business` }, inLanguage: "en-LK" },
    ],
  };
}
export const faqJsonLd = () => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
export function bikeJsonLd(b: PublicBikeModel) {
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "Product", name: `${b.name} Rental — Sri Lanka`, image: `${SITE_URL}${b.image_url}`, description: b.description, category: "Motorcycle rental", brand: { "@type": "Brand", name: b.name.split(" ")[0] },
      offers: [["Daily", b.daily_rate_lkr, "DAY"], ["Weekly", b.weekly_rate_lkr, "WEE"], ["Monthly", b.monthly_rate_lkr, "MON"]].map(([n, p, u]) => ({
        "@type": "Offer", name: `${n} rental`, price: p, priceCurrency: "LKR", availability: b.available_quantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url: `${SITE_URL}/bikes/${b.slug}`, seller: { "@id": `${SITE_URL}/#business` }, priceSpecification: { "@type": "UnitPriceSpecification", price: p, priceCurrency: "LKR", unitCode: u } })) },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE_URL }, { "@type": "ListItem", position: 2, name: "Bikes", item: `${SITE_URL}/bikes` }, { "@type": "ListItem", position: 3, name: b.name, item: `${SITE_URL}/bikes/${b.slug}` }] },
  ] };
}
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
