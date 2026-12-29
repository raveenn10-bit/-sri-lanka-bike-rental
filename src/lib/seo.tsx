import { PLAN_INFO, rateOf } from "@/lib/planInfo";
import type { RentalPlan } from "@/types/database";
import { BUSINESS_INFO, FAQS, RENTAL_POLICY } from "@/lib/constants/business";
import type { PublicBikeModel } from "@/types/database";

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://srilankabikerentals.lk";
export const AREAS = ["Maharagama", "Pannipitiya", "Arawwala", "Kottawa", "Nugegoda", "Homagama", "Boralesgamuwa", "Battaramulla", "Colombo", "Dehiwala", "Mount Lavinia", "Katunayake / Bandaranaike International Airport (pickup & drop-off)", "Dikwella (pickup & drop-off)"];

export function businessJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["AutoRental", "LocalBusiness"],
        "@id": `${SITE_URL}/#business`,
        name: BUSINESS_INFO.name,
        legalName: "EVOLUTION HOLDINGS (PRIVATE) LIMITED",
        alternateName: ["SLB Rentals", "Sri Lanka Bike Rental", "Bike Rentals Maharagama"],
        slogan: "RIDE THE ISLAND. LIVE THE FREEDOM.",
        description: "Scooter and motorcycle rental in Pannipitiya / Maharagama, Colombo, Sri Lanka. Daily, weekly and monthly bike hire for tourists and locals at the same price, with a free helmet, prices in LKR and USD, and pickup or drop-off at Katunayake airport and Dikwella.",
        url: SITE_URL, logo: `${SITE_URL}/images/logo-dark.png`, image: `${SITE_URL}/images/og-image.jpg`,
        telephone: "+94774578474", email: BUSINESS_INFO.email,
        address: { "@type": "PostalAddress", streetAddress: "572/4, Subhasadhaka Mawatha, Arawwala", addressLocality: "Pannipitiya", addressRegion: "Western Province", postalCode: "10230", addressCountry: "LK" },
        hasMap: BUSINESS_INFO.googleMapsUrl,
        openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: RENTAL_POLICY.opens, closes: RENTAL_POLICY.closes }],
        priceRange: "From LKR 2,500 per day", currenciesAccepted: "LKR, USD", paymentAccepted: "Cash, Bank transfer, Card",
        areaServed: AREAS.map((a) => ({ "@type": "Place", name: `${a}, Sri Lanka` })),
        knowsAbout: ["Scooter rental", "Motorcycle rental", "Bike hire in Sri Lanka", "Tourist bike rental Colombo", "Monthly bike rental", "Airport bike delivery Katunayake", "Scooter rental for foreigners in Sri Lanka", "Motorbike touring Sri Lanka"],
        contactPoint: [{ "@type": "ContactPoint", telephone: "+94774578474", contactType: "customer service", availableLanguage: ["English", "Sinhala"], areaServed: "LK" }],
        parentOrganization: { "@type": "Organization", name: "EVOLUTION HOLDINGS (PRIVATE) LIMITED" },
        sameAs: [BUSINESS_INFO.googleMapsUrl, BUSINESS_INFO.facebookUrl, BUSINESS_INFO.instagramUrl, `https://wa.me/${BUSINESS_INFO.whatsappNumberRaw}`],
      },
      ...[["Bike pickup & drop-off — Katunayake (Airport)", 5000], ["Bike pickup & drop-off — Dikwella", 5000]].map(([name, price], i) => ({
        "@type": "Service", "@id": `${SITE_URL}/#delivery-${i}`, name, serviceType: "Motorbike delivery", provider: { "@id": `${SITE_URL}/#business` }, areaServed: { "@type": "Place", name: String(name).split("— ")[1] + ", Sri Lanka" },
        offers: { "@type": "Offer", price, priceCurrency: "LKR", description: "Per pickup or drop-off" } })),
      { "@type": "Service", "@id": `${SITE_URL}/#deposit`, name: "Rental security deposit", provider: { "@id": `${SITE_URL}/#business` },
        description: "Refundable security deposit: LKR 10,000 for Sri Lankan customers; LKR 30,000 or USD equivalent for foreign customers (passport + valid driving licence, no guarantor)." },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: BUSINESS_INFO.name, publisher: { "@id": `${SITE_URL}/#business` }, inLanguage: "en-LK" },
    ],
  };
}
export const faqJsonLd = () => ({ "@context": "https://schema.org", "@type": "FAQPage", "@id": `${SITE_URL}/faq#faq`, speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".faq-q", ".faq-a"] }, mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
export function bikeJsonLd(b: PublicBikeModel, plans: RentalPlan[]) {
  return { "@context": "https://schema.org", "@graph": [
    { "@type": "Product", name: `${b.name} Rental — Sri Lanka`, image: `${SITE_URL}${b.image_url}`, description: b.description, category: "Motorcycle rental", brand: { "@type": "Brand", name: b.name.split(" ")[0] },
      offers: plans.map((k) => [PLAN_INFO[k].label, rateOf(b, k), PLAN_INFO[k].code]).map(([n, p, u]) => ({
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
  estimatedCost: { "@type": "MonetaryAmount", currency: "LKR", value: 2500 },
  supply: [{ "@type": "HowToSupply", name: "NIC (Sri Lankans) or passport (foreigners)" }, { "@type": "HowToSupply", name: "Valid driving licence" }, { "@type": "HowToSupply", name: "Utility bill or paysheet (Sri Lankans only)" }, { "@type": "HowToSupply", name: "Guarantor NIC (Sri Lankans only)" }],
  step: [
    { "@type": "HowToStep", position: 1, name: "Choose a bike and plan", text: "Pick a scooter or motorcycle and a Daily, Weekly or Monthly plan.", url: `${SITE_URL}/bikes` },
    { "@type": "HowToStep", position: 2, name: "Send a booking request", text: "Select pickup and return dates and a pickup location (office, Katunayake or Dikwella) online, or call 077 457 8474. Confirmed bookings cannot be cancelled or changed.", url: `${SITE_URL}/booking` },
    { "@type": "HowToStep", position: 3, name: "Bring your documents", text: "Sri Lankans: NIC, driving licence, guarantor NIC and a utility bill or paysheet (minimum three), deposit LKR 10,000. Foreigners: passport and driving licence only, deposit LKR 30,000 or USD equivalent.", url: `${SITE_URL}/how-to-rent` },
    { "@type": "HowToStep", position: 4, name: "Pick up and ride", text: "Collect the bike with a free helmet and return it with the same fuel level by the return time.", url: `${SITE_URL}/how-to-rent` },
  ],
});

/** Live offer catalogue (from the D1 catalogue) attached to the same business entity. Used on the homepage. */
export function offerCatalogJsonLd(bikes: PublicBikeModel[], plans: RentalPlan[]) {
  const plan = plans[0];
  return { "@context": "https://schema.org", "@type": ["AutoRental", "LocalBusiness"], "@id": `${SITE_URL}/#business`,
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Scooter & motorcycle rentals", itemListElement: bikes.map((b) => ({
          "@type": "Offer", url: `${SITE_URL}/bikes/${b.slug}`, priceCurrency: "LKR", ...(plan && { price: rateOf(b, plan), priceSpecification: { "@type": "UnitPriceSpecification", price: rateOf(b, plan), priceCurrency: "LKR", unitText: PLAN_INFO[plan].unit } }),
          itemOffered: { "@type": "Service", name: `${b.name} rental`, serviceType: b.category === "scooter" ? "Scooter rental" : "Motorcycle rental", url: `${SITE_URL}/bikes/${b.slug}`, provider: { "@id": `${SITE_URL}/#business` } } })) }
  };
}
