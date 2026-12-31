import { getContent } from "@/lib/content";
import type { Metadata } from "next";
import { FaqAccordion } from "@/components/public/HomeInteractive";
import { JsonLd, faqJsonLd, breadcrumbJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Bike Rental FAQ — Documents, Deposit, Mileage & Late Fees",
  description: "Answers about renting a scooter or motorcycle in Sri Lanka: required documents, refundable deposit, mileage, late return charges, helmets and payment.",
  alternates: { canonical: "/faq" },
};

export const revalidate = 60;

export default async function FaqPage() {
  const { faqs } = await getContent();
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-widest text-brand-red">Help Center</span>
      <h1 className="mt-1 mb-8 text-3xl font-extrabold text-brand-charcoal">
        Frequently Asked Questions
      </h1>
      <FaqAccordion faqs={faqs} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={breadcrumbJsonLd("FAQ", "/faq")} />
    </div>
  );
}
