"use client";
import { useEffect, useState } from "react";

/** Number plates of this model that are in the shop now: tap one instead of typing it. */
export function PlatePick({ modelId, value, onPick }: { modelId: string; value: string; onPick: (plate: string) => void }) {
  const [all, setAll] = useState<Record<string, string[]>>({});
  useEffect(() => { let live = true;
    fetch("/api/pos/fleet").then((r) => (r.ok ? r.json() : null)).then((d) => { if (live && d) setAll(Object.fromEntries(d.models.map((m: { id: string; units: { plate: string; status: string }[] }) => [m.id, m.units.filter((u) => u.status === "in").map((u) => u.plate)]))); }).catch(() => null);
    return () => { live = false; }; }, [modelId]);
  const list = all[modelId] || []; const key = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (
    <div className="mt-1.5">
      {list.length > 0 && <div className="flex flex-wrap items-center gap-1.5"><span className="text-[11px] font-bold text-emerald-700">In the shop:</span>
        {list.map((p) => <button key={p} type="button" onClick={() => onPick(p)} className={`rounded-md border-2 px-2 py-1 font-mono text-xs font-extrabold text-slate-900 ${key(p) === key(value) ? "border-brand-red bg-yellow-300" : "border-yellow-500 bg-yellow-100"}`}>{p}</button>)}</div>}
      {!value.trim() && <p className="mt-1 text-[11px] font-semibold text-amber-700">Add the number plate so the fleet shows which bike is out.</p>}
    </div>
  );
}
