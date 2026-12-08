"use client";
import { useEffect, useState } from "react";
import { ImageUpload } from "./ImageUpload";
type Field = { key: string; label: string; long?: boolean; image?: boolean };
export function WebsiteEditor() {
  const [site, setSite] = useState<Record<string, string> | null>(null); const [fields, setFields] = useState<Field[]>([]); const [msg, setMsg] = useState("");
  useEffect(() => { fetch("/api/admin/site").then(async (r) => { const d = await r.json(); if (!r.ok) return setMsg(d.error); setSite(d.site); setFields(d.fields); }); }, []);
  async function save() {
    const body = Object.fromEntries(fields.map((f) => [f.key, site![f.key] ?? ""]));
    const r = await fetch("/api/admin/site", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setMsg(r.ok ? "Saved ✓ — the public website now shows these details" : (await r.json()).error);
  }
  if (!site) return <p className="text-sm text-slate-500">{msg || "Loading…"}</p>;
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm sm:p-6">
      <p className="mb-4 text-sm text-slate-600">Edit the details shown on the public website (header, hero, footer, contact, WhatsApp). Bike photos, prices, discounts & stock: <b>Fleet & Workshop → Bikes & prices</b>.</p>
      <div className="grid gap-3 sm:grid-cols-2">{fields.map((f) => <label key={f.key} className={`text-xs font-bold text-slate-600 ${f.long ? "sm:col-span-2" : ""}`}>{f.label}
        {f.image ? <ImageUpload value={String(site[f.key] ?? "")} onChange={(u) => setSite({ ...site, [f.key]: u })} /> : f.long ? <textarea rows={2} className="mt-1 w-full rounded-lg border px-3 py-2 text-sm font-normal" value={String(site[f.key] ?? "")} onChange={(e) => setSite({ ...site, [f.key]: e.target.value })} />
          : <input className="mt-1 w-full rounded-lg border px-3 py-2 text-sm font-normal" value={String(site[f.key] ?? "")} onChange={(e) => setSite({ ...site, [f.key]: e.target.value })} />}</label>)}</div>
      <div className="mt-4 flex items-center gap-3"><button onClick={save} className="rounded-lg bg-brand-red px-5 py-2.5 text-sm font-bold text-white">Save website details</button><span className="text-sm font-semibold text-emerald-700">{msg}</span></div>
    </div>
  );
}
