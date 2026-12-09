"use client";
import { useEffect, useState } from "react";
import { DemoControls } from "./ModuleTable";
type B = { key: string; size: number; uploaded: string };
export function BackupPanel() {
  const [list, setList] = useState<B[]>([]); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const load = () => fetch("/api/admin/backup").then(async (r) => { const j = await r.json(); r.ok ? setList(j.backups) : setMsg(j.error); });
  useEffect(() => { load(); }, []);
  const post = async (body: object) => { setBusy(true); const r = await fetch("/api/admin/backup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); setBusy(false); setMsg(r.ok ? (j.rows != null ? `Restored ${j.rows} records ✓` : "Backup saved ✓") : j.error); load(); };
  const restoreFile = async (f?: File) => { if (!f || !confirm("Restore from this file? A safety backup is taken first. Records with the same ID will be replaced.")) return; try { await post({ action: "restore", backup: JSON.parse(await f.text()) }); } catch { setMsg("Invalid file"); } };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-white p-4">
        <h3 className="font-extrabold">Backup & restore</h3>
        <p className="mb-3 text-sm text-slate-500">Backups include bikes, plates, customers, bookings, payments, expenses, workshop, parts, staff, settings and SMS. They are stored privately in Cloudflare R2.</p>
        <div className="flex flex-wrap gap-2">
          <button disabled={busy} onClick={() => post({ action: "create" })} className="rounded-lg bg-brand-red px-4 py-2.5 text-sm font-bold text-white">Create backup now</button>
          <a href="/api/admin/backup?now=1" className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-bold text-white">Download backup file</a>
          <label className="cursor-pointer rounded-lg border px-4 py-2.5 text-sm font-bold">Restore from file<input type="file" accept="application/json" className="hidden" onChange={(e) => restoreFile(e.target.files?.[0])} /></label>
        </div>
        {msg && <p className="mt-2 text-sm font-semibold text-emerald-700">{msg}</p>}
      </div>
      <div className="overflow-hidden rounded-2xl border bg-white">{list.map((b) => (
        <div key={b.key} className="flex flex-wrap items-center gap-2 border-b px-4 py-3 text-sm last:border-0">
          <span className="mr-auto font-semibold">{b.key.replace("backups/", "").replace(".json", "")}</span><span className="text-xs text-slate-500">{(b.size / 1024).toFixed(1)} KB</span>
          <a href={`/api/admin/backup?download=${encodeURIComponent(b.key)}`} className="text-xs font-bold text-slate-700">Download</a>
          <button disabled={busy} onClick={() => confirm("Restore this backup? A safety backup is taken first.") && post({ action: "restore", key: b.key })} className="text-xs font-bold text-brand-red">Restore</button></div>))}
        {!list.length && <p className="p-4 text-sm text-slate-400">No backups yet</p>}</div>
      <DemoControls />
    </div>
  );
}
