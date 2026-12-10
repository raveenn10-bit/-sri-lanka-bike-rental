"use client";
import { useCallback, useEffect, useState } from "react";
type T = { id: string; name: string; body: string; auto_send: number };
type L = { id: string; phone: string; template: string; message: string; status: string; created_at: string };
const VARS = ["{name}", "{bike}", "{plate}", "{booking}", "{amount}", "{balance}", "{total}", "{return_date}"];

export function SmsCenter({ tab }: { tab: string }) {
  const [d, setD] = useState<{ settings: Record<string, string | boolean>; templates: T[]; logs: L[]; counts: { customers: number; active: number }; admin: boolean } | null>(null);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => fetch("/api/admin/sms").then(async (r) => { const j = await r.json(); r.ok ? setD(j) : setMsg(j.error); }), []);
  useEffect(() => { load(); }, [load]);
  const post = async (body: object) => { const r = await fetch("/api/admin/sms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json(); if (!r.ok) { setMsg(j.error); return null; } load(); return j; };
  if (!d) return <p className="text-sm text-slate-500">{msg || "Loading…"}</p>;
  const live = d.settings.enabled && d.settings.token && d.settings.sender;
  return (
    <div className="space-y-3">
      <div className={`rounded-xl px-4 py-2 text-sm font-semibold ${live ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{live ? `✓ SMS gateway live (Text.lk · ${d.settings.sender})` : "SMS gateway not connected — messages are logged as “simulated”. Add your Text.lk details in Settings."}</div>
      {msg && <p className="text-sm font-semibold text-brand-deep">{msg}</p>}
      {tab === "Send" && <Send d={d} post={post} setMsg={setMsg} />}
      {tab === "Templates" && <Templates d={d} post={post} />}
      {tab === "Settings" && <Settings d={d} post={post} setMsg={setMsg} />}
      {tab === "Log" && <div className="overflow-x-auto rounded-2xl border bg-white"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Time</th><th className="px-3 py-2">To</th><th className="px-3 py-2">Template</th><th className="px-3 py-2">Message</th><th className="px-3 py-2">Status</th></tr></thead>
        <tbody>{d.logs.map((l) => <tr key={l.id} className="border-t"><td className="whitespace-nowrap px-3 py-2 text-xs">{l.created_at}</td><td className="px-3 py-2">{l.phone}</td><td className="px-3 py-2 text-xs">{l.template}</td><td className="max-w-xs truncate px-3 py-2">{l.message}</td>
          <td className={`px-3 py-2 text-xs font-bold ${l.status === "sent" ? "text-emerald-600" : l.status.startsWith("failed") ? "text-brand-red" : "text-amber-600"}`}>{l.status}</td></tr>)}</tbody></table></div>}
    </div>
  );
}

function Send({ d, post, setMsg }: { d: { templates: T[]; counts: { customers: number; active: number } }; post: (b: object) => Promise<{ total: number; result: Record<string, number> } | null>; setMsg: (s: string) => void }) {
  const [aud, setAud] = useState("one"); const [phones, setPhones] = useState(""); const [name, setName] = useState(""); const [tpl, setTpl] = useState(""); const [text, setText] = useState(""); const [busy, setBusy] = useState(false);
  const pick = (id: string) => { setTpl(id); setText(d.templates.find((t) => t.id === id)?.body ?? ""); };
  async function send() {
    const n = aud === "all" ? d.counts.customers : aud === "active" ? d.counts.active : phones.split(/[,\n]/).filter((x) => x.trim()).length;
    if (n > 1 && !confirm(`Send this SMS to ${n} people?`)) return;
    setBusy(true); const j = await post({ action: "send", audience: aud, phones, name, message: text, template: tpl || "manual" }); setBusy(false);
    if (j) setMsg(`Done: ${j.total} message(s) — ${Object.entries(j.result).map(([k, v]) => `${v} ${k}`).join(", ")}`);
  }
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  return (
    <div className="grid gap-4 rounded-2xl border bg-white p-4 lg:grid-cols-2">
      <div className="space-y-3">
        <p className="text-xs font-bold uppercase text-slate-500">1. Who</p>
        <div className="grid grid-cols-3 gap-1">{[["one", "Number(s)"], ["active", `Active renters (${d.counts.active})`], ["all", `All customers (${d.counts.customers})`]].map(([k, l]) =>
          <button key={k} onClick={() => setAud(k)} className={`rounded-lg border px-2 py-2 text-xs font-bold ${aud === k ? "border-brand-red bg-red-50 text-brand-red" : ""}`}>{l}</button>)}</div>
        {aud === "one" && <><textarea rows={2} className={inp} placeholder="0771234567, 0712345678" value={phones} onChange={(e) => setPhones(e.target.value)} />
          <input className={inp} placeholder="Name for {name} (optional)" value={name} onChange={(e) => setName(e.target.value)} /></>}
        <p className="text-xs font-bold uppercase text-slate-500">2. Template (optional)</p>
        <select className={inp} value={tpl} onChange={(e) => pick(e.target.value)}><option value="">— Custom message —</option>{d.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase text-slate-500">3. Message</p>
        <textarea rows={6} className={inp} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your message… use {name} for the customer's name" />
        <p className="text-xs text-slate-500">{text.length} chars · {Math.max(1, Math.ceil(text.length / 160))} SMS each</p>
        <div className="rounded-xl bg-slate-100 p-3 text-sm"><p className="mb-1 text-[10px] font-bold uppercase text-slate-500">Preview</p>{text.replace(/\{name\}/g, name || "Kasun") || "…"}</div>
        <button disabled={busy || !text.trim()} onClick={send} className="w-full rounded-xl bg-brand-red py-3 font-extrabold text-white disabled:opacity-40">{busy ? "Sending…" : "Send SMS"}</button>
      </div>
    </div>
  );
}

function Templates({ d, post }: { d: { templates: T[]; admin: boolean }; post: (b: object) => Promise<unknown> }) {
  const [e, setE] = useState<Partial<T> | null>(null);
  const inp = "w-full rounded-lg border border-slate-200 px-3 py-2 text-sm";
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-2xl border bg-white p-3"><p className="text-sm text-slate-600"><b>Auto</b> templates are sent automatically from the POS (advance, handover, extension, payment, return).</p>
        <button onClick={() => setE({ id: "", name: "", body: "", auto_send: 0 })} className="rounded-lg bg-brand-red px-3 py-2 text-xs font-bold text-white">+ New</button></div>
      <div className="grid gap-3 md:grid-cols-2">{d.templates.map((t) => <div key={t.id} className="rounded-2xl border bg-white p-4">
        <div className="flex items-center justify-between"><b>{t.name}</b>{t.auto_send ? <span className="rounded-full bg-emerald-100 px-2 text-[10px] font-bold text-emerald-700">AUTO</span> : <span className="rounded-full bg-slate-100 px-2 text-[10px] font-bold">MANUAL</span>}</div>
        <p className="mt-1 text-sm text-slate-600">{t.body}</p>
        <div className="mt-2 flex gap-3 text-xs font-bold"><button onClick={() => setE(t)} className="text-brand-red">Edit</button>
          {d.admin && <button onClick={() => confirm("Delete template?") && post({ action: "delete_template", id: t.id })} className="text-slate-400">Delete</button>}</div></div>)}</div>
      {e && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" onClick={() => setE(null)}>
        <div className="w-full max-w-lg space-y-2 rounded-2xl bg-white p-5" onClick={(x) => x.stopPropagation()}>
          <h3 className="text-lg font-extrabold">{e.id ? "Edit template" : "New template"}</h3>
          {!d.templates.some((t) => t.id === e.id) && <input className={inp} placeholder="Short code (e.g. wish_vesak)" value={e.id} onChange={(x) => setE({ ...e, id: x.target.value })} />}
          <input className={inp} placeholder="Name" value={e.name} onChange={(x) => setE({ ...e, name: x.target.value })} />
          <textarea rows={5} className={inp} value={e.body} onChange={(x) => setE({ ...e, body: x.target.value })} />
          <div className="flex flex-wrap gap-1">{VARS.map((v) => <button key={v} type="button" onClick={() => setE({ ...e, body: (e.body || "") + v })} className="rounded bg-slate-100 px-2 py-1 text-xs font-mono">{v}</button>)}</div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!e.auto_send} onChange={(x) => setE({ ...e, auto_send: x.target.checked ? 1 : 0 })} />Send automatically (POS events)</label>
          <div className="flex justify-end gap-2 pt-2"><button onClick={() => setE(null)} className="rounded-lg border px-4 py-2 text-sm font-bold">Cancel</button>
            <button onClick={async () => { if (await post({ action: "template", ...e })) setE(null); }} className="rounded-lg bg-brand-red px-5 py-2 text-sm font-bold text-white">Save</button></div>
        </div></div>}
    </div>
  );
}

function Settings({ d, post, setMsg }: { d: { settings: Record<string, string | boolean>; admin: boolean }; post: (b: object) => Promise<unknown>; setMsg: (s: string) => void }) {
  const [s, setS] = useState({ enabled: !!d.settings.enabled, sender: String(d.settings.sender || ""), token: String(d.settings.token || "") });
  const [test, setTest] = useState("");
  if (!d.admin) return <p className="rounded-2xl bg-white p-4 text-sm">Only the administrator can change SMS settings.</p>;
  const inp = "mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm";
  return (
    <div className="max-w-xl space-y-3 rounded-2xl border bg-white p-4">
      <p className="text-sm text-slate-600">Provider: <b>Text.lk</b> (Sri Lanka). Get your API token and approved Sender ID from your Text.lk dashboard.</p>
      <label className="block text-xs font-bold text-slate-600">API token<input className={inp} value={s.token} onChange={(e) => setS({ ...s, token: e.target.value })} placeholder="Paste Text.lk API token" /></label>
      <label className="block text-xs font-bold text-slate-600">Sender ID (max 11 chars)<input className={inp} value={s.sender} maxLength={11} onChange={(e) => setS({ ...s, sender: e.target.value })} placeholder="e.g. SLBikeRent" /></label>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={s.enabled} onChange={(e) => setS({ ...s, enabled: e.target.checked })} />Enable real SMS sending</label>
      <button onClick={async () => { if (await post({ action: "settings", ...s })) setMsg("SMS settings saved ✓"); }} className="rounded-lg bg-brand-red px-5 py-2.5 text-sm font-bold text-white">Save settings</button>
      <OtpToggle setMsg={setMsg} />
      <div className="flex gap-2 border-t pt-3"><input className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="Test number 07XXXXXXXX" value={test} onChange={(e) => setTest(e.target.value)} />
        <button onClick={async () => { const j = (await post({ action: "send", audience: "one", phones: test, message: "Test SMS from Sri Lanka Bike Rentals ✓" })) as { result: Record<string, number> } | null; if (j) setMsg("Test: " + Object.keys(j.result).join(", ")); }} className="rounded-lg bg-slate-800 px-4 text-sm font-bold text-white">Test</button></div>
    </div>
  );
}

function OtpToggle({ setMsg }: { setMsg: (s: string) => void }) {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => { fetch("/api/admin/otp").then((r) => r.json()).then((d) => setOn(!!d.required)); }, []);
  if (on == null) return null;
  return <label className="flex items-center gap-2 border-t pt-3 text-sm font-bold"><input type="checkbox" checked={on} onChange={async (e) => { const v = e.target.checked; const r = await fetch("/api/admin/otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "setting", required: v }) }); if (r.ok) { setOn(v); setMsg(v ? "OTP verification ON" : "OTP verification OFF"); } }} />
    Require customer OTP when adding a customer and when issuing a bill (new rental / return)</label>;
}
