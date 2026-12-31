import { getPlanSettings } from "@/lib/plans";
import { PLAN_INFO, kmLabel, rateOf } from "@/lib/planInfo";
import Link from "next/link";
import { formatLKR } from "@/lib/utils";
import type { PublicBikeModel } from "@/types/database";
import type { QA } from "@/lib/seo-content";
import { Usd } from "./Usd";

export function QuickAnswer({ children }: { children: React.ReactNode }) {
  return <p className="quick-answer mt-4 rounded-2xl border-l-4 border-brand-red bg-red-50/60 p-4 text-base leading-relaxed text-slate-700"><b>Quick answer: </b>{children}</p>;
}
export function FaqList({ faqs }: { faqs: readonly QA[] }) {
  return (
    <div className="mt-4 divide-y rounded-2xl border bg-white">
      {faqs.map((f) => (
        <details key={f.q} className="group p-4" open>
          <summary className="faq-q cursor-pointer list-none font-bold text-brand-charcoal">{f.q}</summary>
          <p className="faq-a mt-2 text-sm leading-relaxed text-slate-600">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
export async function PriceTable({ bikes, place }: { bikes: PublicBikeModel[]; place: string }) {
  const { plans, kms } = await getPlanSettings();
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border bg-white">
      <table className="w-full text-sm">
        <caption className="sr-only">Scooter and motorbike rental prices for {place}</caption>
        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">Bike</th>{plans.map((p) => <th key={p} className="p-3 capitalize">{PLAN_INFO[p].per}<span className="block text-[10px] font-semibold normal-case text-emerald-700">{kmLabel(kms[p])}</span></th>)}</tr></thead>
        <tbody>{bikes.map((b) => (
          <tr key={b.slug} className="border-t">
            <td className="p-3"><Link href={`/bikes/${b.slug}`} className="font-bold text-brand-charcoal hover:text-brand-red">{b.name}</Link><div className="text-xs text-slate-500">{b.engine_cc}cc · {b.transmission}</div></td>
            {plans.map((p) => <td key={p} className="p-3 font-bold">{formatLKR(rateOf(b, p))}<Usd lkr={rateOf(b, p)} className="block" /></td>)}
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}
export function BookCta({ text = "Book your bike", wa = "Hello Sri Lanka Bike Rentals, I'd like to rent a bike." }: { text?: string; wa?: string }) {
  return (
    <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
      <Link href="/booking" className="rounded-xl bg-brand-red px-6 py-3 text-center text-sm font-extrabold text-white shadow-lg hover:bg-red-700">{text}</Link>
      <a href={`https://wa.me/94774578474?text=${encodeURIComponent(wa)}`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-emerald-600 px-6 py-3 text-center text-sm font-extrabold text-white">WhatsApp us</a>
      <a href="tel:+94774578474" className="rounded-xl border-2 border-brand-charcoal px-6 py-3 text-center text-sm font-extrabold text-brand-charcoal">Call 077 457 8474</a>
    </div>
  );
}
export function FindUs() {
  return (
    <div className="mt-4 grid gap-3 rounded-2xl border bg-white p-4 text-sm sm:grid-cols-3">
      <div><p className="text-xs font-bold uppercase text-slate-400">Address</p><address className="not-italic font-semibold text-slate-700">572/4, Subhasadhaka Mawatha, Arawwala, Pannipitiya 10230, Sri Lanka</address></div>
      <div><p className="text-xs font-bold uppercase text-slate-400">Opening hours</p><p className="font-semibold text-slate-700">Every day, 8:00 AM – 6:00 PM</p></div>
      <div><p className="text-xs font-bold uppercase text-slate-400">Directions</p><a href="https://share.google/nbKlJKKi0mNRFFwq3" target="_blank" rel="noopener noreferrer" className="font-bold text-brand-red hover:underline">Open in Google Maps →</a></div>
    </div>
  );
}
