"use client";
export function PrintButton() { return <button onClick={() => window.print()} className="rounded-lg bg-brand-charcoal px-4 py-2 text-sm font-bold text-white">Print / Save PDF (A4)</button>; }
export function BackButton() { return <button onClick={() => history.back()} className="rounded-lg bg-white px-4 py-2 text-sm font-bold">← Back</button>; }
