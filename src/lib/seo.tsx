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
        knowsAbout: ["Scooter rental", "Motorcycle rental", "Bike hire in Sri Lanka", "Tourist bike rental Colombo", "Monthly bike rental"],
        contactPoint: [{ "@type": "ContactPoint", telephone: "+94774578474", contactType: "customer service", availableLanguage: ["English", "Sinhala"], areaServed: "LK" }],
        parentOrganization: { "@type": "Organization", name: "EVOLUTION HOLDINGS (PRIVATE) LIMITED" },
        sameAs: [BUSINESS_INFO.googleMapsUrl, BUSINESS_INFO.facebookUrl, BUSINESS_INFO.instagramUrl, `https://wa.me/${BUSINESS_INFO.whatsappNumberRaw}`],
        hasOfferCatalog: { "@type": "OfferCatalog", name: "Scooter & motorcycle rentals", itemListElement: bikes.map((b) => ({
          "@type": "Offer", url: `${SITE_URL}/bikes/${b.slug}`, priceCurrency: "LKR", price: b.daily_rate_lkr,
          priceSpecification: { "@type": "UnitPriceSpecification", price: b.daily_rate_lkr, priceCurrency: "LKR", unitText: "DAY" },
          itemOffered: { "@type": "Product", name: `${b.name} rental`, category: b.category } })) },
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: BUSINESS_INFO.name, publisher: { "@id": `${SITE_URL}/#business` }, inLanguage: "en-LK" },
    ],
  };
}
export const faqJsonLd = () => ({ "@context": "https://schema.org", "@type": "FAQPage", "@id": `${SITE_URL}/faq#faq`, speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".faq-q", ".faq-a"] }, mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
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

/** BreadcrumbList for simple one-level pages. */
export const breadcrumbJsonLd = (name: string, path: string) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE_URL }, { "@type": "ListItem", position: 2, name, item: `${SITE_URL}${path}` }],
});

/** HowTo for the rental process (AEO / AI overviews). */
export const howToRentJsonLd = () => ({
  "@context": "https://schema.org", "@type": "HowTo", name: "How to rent a scooter or motorcycle in Sri Lanka",
  description: "Steps to rent a bike from Sri Lanka Bike Rentals in Maharagama / Pannipitiya, Colombo.",
  estimatedCost: { "@type": "MonetaryAmount", currency: "LKR", value: 2000 },
  supply: [{ "@type": "HowToSupply", name: "NIC or passport" }, { "@type": "HowToSupply", name: "Valid driving licence" }, { "@type": "HowToSupply", name: "Recent water or electricity bill" }, { "@type": "HowToSupply", name: "Guarantor with original NIC" }],
  step: [
    { "@type": "HowToStep", position: 1, name: "Choose a bike and plan", text: "Pick a scooter or motorcycle and a Daily, Weekly or Monthly plan.", url: `${SITE_URL}/bikes` },
    { "@type": "HowToStep", position: 2, name: "Send a booking request", text: "Select pickup and return dates online or message us on WhatsApp at 077 457 8474.", url: `${SITE_URL}/booking` },
    { "@type": "HowToStep", position: 3, name: "Bring your documents", text: "Bring your NIC or passport, driving licence, a recent utility bill and a guarantor with an original NIC.", url: `${SITE_URL}/how-to-rent` },
    { "@type": "HowToStep", position: 4, name: "Pick up and ride", text: "Collect the bike with a free helmet and return it with the same fuel level by the return time.", url: `${SITE_URL}/how-to-rent` },
  ],
});
