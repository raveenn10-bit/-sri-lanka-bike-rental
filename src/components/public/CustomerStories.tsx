"use client";
import { useState } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { Star, X, ChevronLeft, ChevronRight, ExternalLink, Quote } from "lucide-react";

export type Review = { id: string; name: string; country?: string | null; rating: number; text: string; photo?: string | null; source?: string | null };
const PHOTOS = Array.from({ length: 9 }, (_, i) => `/images/gallery/rider-${i + 1}.webp`);
const SPAN = ["row-span-2", "", "row-span-2", "", "row-span-2", "", "", "row-span-2", ""];

export function CustomerStories({ reviews, googleUrl, whatsappUrl }: { reviews: Review[]; googleUrl: string; whatsappUrl: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const go = (d: number) => setOpen((v) => (v == null ? v : (v + d + PHOTOS.length) % PHOTOS.length));
  return (
    <section className="bg-brand-surface py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-red">Customer Service</span>
          <h2 className="mt-2 text-3xl font-extrabold text-brand-charcoal sm:text-4xl">Our Happy Riders</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">Real customers who explored Sri Lanka with our bikes — from tea-country mountains to paddy-field roads.</p>
        </div>

        <div className="mt-8 grid auto-rows-[140px] grid-cols-2 gap-3 sm:auto-rows-[180px] md:grid-cols-3 lg:grid-cols-4">
          {PHOTOS.map((src, i) => (
            <motion.button key={src} onClick={() => setOpen(i)} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 4) * 0.06 }}
              className={`group relative overflow-hidden rounded-2xl bg-slate-200 ${SPAN[i]}`} aria-label="Open photo">
              <Image src={src} alt="Sri Lanka Bike Rentals customer" fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover transition duration-500 group-hover:scale-110" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 transition group-hover:opacity-100" />
            </motion.button>
          ))}
        </div>

        {reviews.length > 0 && <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{reviews.map((r) => (
          <motion.figure key={r.id} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Quote className="absolute right-5 top-5 h-8 w-8 text-red-100" />
            <div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, k) => <Star key={k} className={`h-4 w-4 ${k < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />)}</div>
            <blockquote className="mt-3 text-sm leading-relaxed text-slate-700">“{r.text}”</blockquote>
            <figcaption className="mt-4 flex items-center gap-3">
              {r.photo ? <Image src={r.photo} alt={r.name} width={40} height={40} className="h-10 w-10 rounded-full object-cover" /> : <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-red font-bold text-white">{r.name[0]}</span>}
              <span><b className="block text-sm text-brand-charcoal">{r.name}</b><span className="text-xs text-slate-500">{[r.country, r.source && `via ${r.source}`].filter(Boolean).join(" · ")}</span></span>
            </figcaption>
          </motion.figure>))}</div>}

        <div className="mt-10 flex flex-col items-center justify-center gap-3 rounded-2xl bg-brand-charcoal p-6 text-center text-white sm:flex-row sm:text-left">
          <div className="sm:mr-auto"><p className="text-lg font-extrabold">Rode with us? We'd love your recommendation!</p><p className="text-sm text-slate-300">Share your experience on Google or send us your photo on WhatsApp.</p></div>
          <a href={googleUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-charcoal hover:bg-amber-300"><Star className="h-4 w-4 fill-amber-400 text-amber-400" />Recommend us on Google<ExternalLink className="h-3.5 w-3.5" /></a>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#25D366] px-5 py-3 text-sm font-bold text-white">Send your photo</a>
        </div>
      </div>

      <AnimatePresence>{open != null && (
        <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(null)}>
          <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" aria-label="Close"><X className="h-6 w-6" /></button>
          <button onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-3 rounded-full bg-white/10 p-2 text-white" aria-label="Previous"><ChevronLeft className="h-7 w-7" /></button>
          <motion.div key={open} initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative h-[80vh] w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <Image src={PHOTOS[open]} alt="Customer photo" fill sizes="100vw" className="object-contain" />
          </motion.div>
          <button onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-3 rounded-full bg-white/10 p-2 text-white" aria-label="Next"><ChevronRight className="h-7 w-7" /></button>
        </motion.div>)}</AnimatePresence>
    </section>
  );
}
