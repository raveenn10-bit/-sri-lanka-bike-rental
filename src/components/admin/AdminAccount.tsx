"use client";
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
export function AdminAccount() {
  const [f, setF] = useState({ username: "", current_password: "", new_password: "", confirm: "" }); const [msg, setMsg] = useState(""); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/admin/account").then((r) => r.json()).then((d) => setF((x) => ({ ...x, username: d.username || "" }))); }, []);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(""); setOk(false);
    if (f.new_password && f.new_password !== f.confirm) return setMsg("New passwords do not match");
    setBusy(true); const r = await fetch("/api/admin/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); const d = await r.json(); setBusy(false);
    if (!r.ok) return setMsg(d.error); setOk(true); setMsg("Saved ✓ — use the new details next time you sign in (Admin & ERP portals)"); setF({ ...f, current_password: "", new_password: "", confirm: "" });
  }
  const inp = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  return (
    <form onSubmit={save} className="max-w-md space-y-3 rounded-2xl border bg-white p-5">
      <h3 className="flex items-center gap-2 font-extrabold"><KeyRound className="h-5 w-5 text-brand-red" />Admin username &amp; password</h3>
      <label className="block text-xs font-bold text-slate-600">Username<input required className={inp} value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoComplete="username" /></label>
      <label className="block text-xs font-bold text-slate-600">New password <span className="font-normal">(leave blank to keep current)</span><input type="password" className={inp} value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} autoComplete="new-password" /></label>
      {f.new_password && <label className="block text-xs font-bold text-slate-600">Confirm new password<input type="password" className={inp} value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} autoComplete="new-password" /></label>}
      <label className="block text-xs font-bold text-slate-600">Current password (required)<input required type="password" className={inp} value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} autoComplete="current-password" /></label>
      {msg && <p className={`text-sm font-semibold ${ok ? "text-emerald-700" : "text-brand-red"}`}>{msg}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-brand-red py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? "Saving…" : "Save changes"}</button>
    </form>
  );
}
