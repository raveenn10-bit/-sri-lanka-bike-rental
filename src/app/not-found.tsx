import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: true } };
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
      <h1 className="text-3xl font-extrabold">Page not found</h1>
      <p className="max-w-sm text-slate-600">This page does not exist or has moved. Our bikes and prices are on the pages below.</p>
      <div className="flex flex-wrap justify-center gap-3 font-bold"><Link href="/" className="rounded-xl bg-brand-red px-5 py-3 text-white">Home</Link><Link href="/bikes" className="rounded-xl border bg-white px-5 py-3">See bikes</Link><a href="tel:+94774578474" className="rounded-xl border bg-white px-5 py-3">077 457 8474</a></div>
    </main>
  );
}
