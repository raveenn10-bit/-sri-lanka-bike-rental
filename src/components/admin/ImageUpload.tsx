"use client";
import { useState } from "react";
export function ImageUpload({ value, onChange }: { value?: string; onChange: (url: string) => void }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function pick(file?: File) {
    if (!file) return; setBusy(true); setErr("");
    const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/admin/upload", { method: "POST", body: fd }); const d = await r.json(); setBusy(false);
    r.ok ? onChange(d.url) : setErr(d.error);
  }
  return (
    <div className="mt-1 flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {value ? <img src={value} alt="" className="h-16 w-16 rounded-lg border object-contain" /> : <div className="h-16 w-16 rounded-lg border border-dashed" />}
      <label className="cursor-pointer rounded-lg bg-slate-800 px-3 py-2 text-xs font-bold text-white">{busy ? "Uploading…" : "Upload image"}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} /></label>
      {value && <button type="button" onClick={() => onChange("")} className="text-xs text-slate-500">Remove</button>}
      {err && <span className="text-xs text-brand-red">{err}</span>}
    </div>
  );
}
