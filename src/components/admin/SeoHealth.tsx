"use client";
import { useEffect, useState } from "react";
type D = { contentUpdated: string; counts: Record<string, number>; coverage: Record<string, number>; duplicates: string[]; issues: string[]; external: Record<string, string>;
  pages: { url: string; type: string; title: string; schema: string[]; faqs: number }[] };
const CHECK = ["Unique title (≤ 60 chars) and description (≤ 160)", "Quick answer at the top", "Prices only from the live catalogue", "FAQ answers match policy (deposits, documents, delivery)", "Official source links for legal topics", "Internal links to bikes, areas and booking", "Updated date set", "Added to sitemap (automatic) — request indexing in Search Console"];
export function SeoHealth() {
  const [d, setD] = useState<D | null>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/admin/seo-health").then(async (r) => { const j = await r.json(); r.ok ? setD(j) : setErr(j.error); }); }, []);
  if (err) return <p className="text-brand-red">{err}</p>;
  if (!d) return <p className="text-slate-400">Loading…</p>;
  const pct = (k: string) => Math.round((d.coverage[k] / d.coverage.total) * 100);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{Object.entries(d.counts).map(([k, v]) => <div key={k} className="rounded-2xl bg-white p-4 shadow-sm"><p className="text-[11px] font-bold uppercase text-slate-400">{k.replace(/([A-Z])/g, " $1")}</p><p className="text-2xl font-extrabold">{v}</p></div>)}</div>
      <div className="rounded-2xl bg-white p-4 shadow-sm"><h3 className="mb-2 font-extrabold">Coverage ({d.coverage.total} SEO pages)</h3>
        {["titles", "descriptions", "canonical", "quickAnswers", "images"].map((k) => <div key={k} className="mb-2"><div className="flex justify-between text-sm"><span className="capitalize">{k.replace(/([A-Z])/g, " $1")}</span><b>{pct(k)}%</b></div>
          <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${pct(k)}%` }} /></div></div>)}</div>
      <div className="rounded-2xl bg-white p-4 shadow-sm"><h3 className="mb-2 font-extrabold">Issues ({d.issues.length + d.duplicates.length})</h3>
        {!d.issues.length && !d.duplicates.length ? <p className="text-sm text-emerald-700">No issues found ✓</p> : <ul className="list-disc space-y-1 pl-5 text-sm">{d.issues.map((i) => <li key={i}>{i}</li>)}{d.duplicates.map((u) => <li key={u}>Duplicate title: {u}</li>)}</ul>}</div>
      <div className="rounded-2xl bg-white p-4 shadow-sm"><h3 className="mb-2 font-extrabold">External tools</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">{Object.entries(d.external).map(([k, v]) => <div key={k} className="flex justify-between rounded-xl bg-slate-50 p-3"><span className="capitalize">{k.replace(/([A-Z])/g, " $1")}</span><b className={v === "Not connected" ? "text-slate-400" : "text-emerald-700"}>{v}</b></div>)}</div></div>
      <div className="rounded-2xl bg-white p-4 shadow-sm"><h3 className="mb-2 font-extrabold">Publishing checklist (guides & locations)</h3><ul className="space-y-1 text-sm">{CHECK.map((c) => <li key={c}>☐ {c}</li>)}</ul></div>
      <div className="rounded-2xl bg-white p-4 shadow-sm"><h3 className="mb-2 font-extrabold">Pages</h3>
        <div className="space-y-2">{d.pages.map((p) => <div key={p.url} className="rounded-xl border p-2 text-xs"><p className="font-bold">{p.title}</p><p className="text-slate-500">{p.type} · {p.url} · {p.schema.join(", ")} · {p.faqs} FAQs</p></div>)}</div></div>
      <p className="text-xs text-slate-400">Content last updated {d.contentUpdated}. Live search metrics appear only after Search Console / GA4 are connected.</p>
    </div>
  );
}
