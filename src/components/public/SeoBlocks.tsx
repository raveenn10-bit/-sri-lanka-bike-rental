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
export function PriceTable({ bikes, place }: { bikes: PublicBikeModel[]; place: string }) {
  return (
    <div className="mt-4 overflow-x-auto rounded-2xl border bg-white">
      <table className="w-full text-sm">
        <caption className="sr-only">Scooter and motorbike rental prices for {place}</caption>
        <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">Bike</th><th className="p-3">Day</th><th className="p-3">Week</th><th className="p-3">Month</th></tr></thead>
        <tbody>{bikes.map((b) => (
          <tr key={b.slug} className="border-t">
            <td className="p-3"><Link href={`/bikes/${b.slug}`} className="font-bold text-brand-charcoal hover:text-brand-red">{b.name}</Link><div className="text-xs text-slate-500">{b.engine_cc}cc · {b.transmission}</div></td>
            <td className="p-3 font-bold">{formatLKR(b.daily_rate_lkr)}<Usd lkr={b.daily_rate_lkr} className="block" /></td>
            <td className="p-3">{formatLKR(b.weekly_rate_lkr)}</td><td className="p-3">{formatLKR(b.monthly_rate_lkr)}</td>
          </tr>))}
        </tbody>
      </table>
    </div>
  );
}
export function BookCta({ text = "Book your bike" }: { text?: string }) {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link href="/booking" className="rounded-xl bg-brand-red px-6 py-3 text-sm font-extrabold text-white shadow-lg hover:bg-red-700">{text}</Link>
      <a href="tel:+94774578474" className="rounded-xl border-2 border-brand-charcoal px-6 py-3 text-sm font-extrabold text-brand-charcoal">Call 077 457 8474</a>
    </div>
  );
}
