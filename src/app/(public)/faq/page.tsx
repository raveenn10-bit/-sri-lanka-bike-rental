import type { Metadata } from "next";
import { FaqAccordion } from "@/components/public/HomeInteractive";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
};

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <span className="text-xs font-bold uppercase tracking-widest text-brand-red">Help Center</span>
      <h1 className="mt-1 mb-8 text-3xl font-extrabold text-brand-charcoal">
        Frequently Asked Questions
      </h1>
      <FaqAccordion />
    </div>
  );
}
