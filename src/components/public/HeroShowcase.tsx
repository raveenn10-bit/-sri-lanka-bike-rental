"use client";
import { PLAN_INFO, rateOf } from "@/lib/planInfo";
import type { RentalPlan } from "@/types/database";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MessageCircle, Sparkles, ShieldCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { useSite } from "@/components/public/SiteContext";
import { formatLKR, cutoutSrc } from "@/lib/utils";
import type { PublicBikeModel } from "@/types/database";

export function HeroShowcase({ bikes, plans }: { bikes: PublicBikeModel[]; plans: RentalPlan[] }) {
  const BUSINESS_INFO = useSite();
  const list = bikes.filter((b) => b.is_active);
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce || list.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % list.length), 4200);
    return () => clearInterval(t);
  }, [list.length, reduce]);
  const bike = list[i];
  if (!bike) return null;
  const go = (d: number) => setI((v) => (v + d + list.length) % list.length);

  return (
    <section className="relative overflow-hidden bg-[#0b0b0f] text-white">
      {/* layered background */}
      <div className="absolute inset-0">
        <Image src={(BUSINESS_INFO as unknown as { heroImage?: string }).heroImage || "/images/hero/hero-coastal-fleet.webp"} alt="" fill priority className="object-cover opacity-20 blur-[2px]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(220,38,38,0.55)_0%,rgba(127,29,29,0.35)_30%,rgba(11,11,15,0.95)_70%)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:48px_48px]" />
        <motion.div aria-hidden className="absolute left-1/2 top-1/2 h-[42rem] w-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10"
          animate={reduce ? undefined : { rotate: 360 }} transition={{ duration: 60, repeat: Infinity, ease: "linear" }}>
          <span className="absolute -top-1.5 left-1/2 h-3 w-3 rounded-full bg-brand-red shadow-[0_0_20px_6px_rgba(220,38,38,0.7)]" />
        </motion.div>
        <div className="absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5" />
      </div>

      {/* giant watermark name */}
      <AnimatePresence mode="wait">
        <motion.p key={bike.slug + "w"} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -40 }} transition={{ duration: 0.6 }}
          className="pointer-events-none absolute inset-x-0 top-[30%] select-none text-center text-[16vw] font-black uppercase leading-none tracking-tighter text-white/[0.05] lg:text-[11rem]">
          {bike.name.split(" ").slice(-1)[0]}
        </motion.p>
      </AnimatePresence>

      <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 text-center sm:px-6 sm:pt-16">
        <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-950/60 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-red-200 backdrop-blur">
          <Sparkles className="h-3.5 w-3.5 text-brand-red" /> <h1 className="text-xs font-bold">Sri Lanka Bike Rentals – Scooter &amp; Motorcycle Hire in Colombo</h1>
        </motion.span>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="mt-4 text-4xl font-extrabold tracking-tight sm:text-6xl" aria-hidden="false">
          {BUSINESS_INFO.heroHeadline.split(". ")[0]}{BUSINESS_INFO.heroHeadline.includes(". ") ? ". " : ""}<span className="bg-gradient-to-r from-red-400 to-brand-red bg-clip-text text-transparent">{BUSINESS_INFO.heroHeadline.split(". ").slice(1).join(". ")}</span>
        </motion.p>
        <p className="mx-auto mt-3 max-w-xl text-base text-slate-300 sm:text-lg">{BUSINESS_INFO.subTagline}</p>

        {/* center pop-up bike */}
        <div className="relative mx-auto mt-4 h-[300px] max-w-3xl sm:h-[420px]">
          <div className="absolute bottom-6 left-1/2 h-10 w-2/3 -translate-x-1/2 rounded-[100%] bg-black/70 blur-2xl" />
          <AnimatePresence mode="wait">
            <motion.div key={bike.slug} className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.4, y: 80, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
              exit={{ opacity: 0, scale: 1.15, y: -30, filter: "blur(8px)" }}
              transition={{ type: "spring", stiffness: 140, damping: 16 }}>
              <motion.div className="relative h-full w-full" animate={reduce ? undefined : { y: [0, -10, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
                <Image src={cutoutSrc(bike.image_url)} alt={bike.name} fill priority sizes="(max-width:768px) 90vw, 700px"
                  className="object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)]" />
              </motion.div>
            </motion.div>
          </AnimatePresence>
          <button onClick={() => go(-1)} aria-label="Previous bike" className="absolute left-0 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-white/10 p-2.5 backdrop-blur hover:bg-brand-red"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => go(1)} aria-label="Next bike" className="absolute right-0 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-white/10 p-2.5 backdrop-blur hover:bg-brand-red"><ChevronRight className="h-5 w-5" /></button>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={bike.slug + "i"} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mx-auto -mt-2 inline-flex flex-wrap items-center justify-center gap-x-5 gap-y-1 rounded-2xl border border-white/10 bg-white/5 px-5 py-3 backdrop-blur">
            <span className="text-lg font-extrabold">{bike.name}</span>
            <span className="text-sm text-slate-300">{bike.engine_cc}cc • {bike.transmission}</span>
            {plans[0] && <span className="text-sm font-bold text-red-300">{formatLKR(rateOf(bike, plans[0]))}{PLAN_INFO[plans[0]].suffix}</span>}{(bike as { discount_pct?: number }).discount_pct ? <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-extrabold text-black">-{(bike as { discount_pct?: number }).discount_pct}% OFF</span> : null}
            <span className="inline-flex items-center gap-1 text-xs text-emerald-300"><ShieldCheck className="h-3.5 w-3.5" />{bike.available_quantity > 0 ? "Available" : "Fully booked"}</span>
          </motion.div>
        </AnimatePresence>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/booking?bike=${bike.slug}`} className="rounded-xl bg-brand-red px-6 py-3.5 text-sm font-bold shadow-lg shadow-red-900/40 transition hover:bg-brand-deep">Book {bike.name}</Link>
          <Link href="/bikes" className="rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold backdrop-blur transition hover:bg-white hover:text-brand-charcoal">Explore All Bikes</Link>
          <a href={BUSINESS_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-6 py-3.5 text-sm font-bold text-emerald-200 transition hover:bg-emerald-500 hover:text-white"><MessageCircle className="h-4 w-4" />WhatsApp</a>
        </div>
        <div className="mt-6 flex justify-center gap-1.5">
          {list.map((b, k) => <button key={b.slug} onClick={() => setI(k)} aria-label={b.name} className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-brand-red" : "w-3 bg-white/30"}`} />)}
        </div>
      </div>
    </section>
  );
}
