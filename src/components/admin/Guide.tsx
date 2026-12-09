"use client";
import { useState } from "react";
const G: { t: string; e: string; steps: string[] }[] = [
  { t: "Start a rental (POS)", e: "🏍️", steps: ["Open POS → ➕ New rental.", "Tap the bike model (only bikes in stock can be picked).", "Search the customer by NIC or phone. Returning customers fill in automatically; new customers — type name, phone and NIC.", "Choose Daily / Weekly / Monthly and use + / − for how many.", "Enter the number plate and the odometer reading.", "Enter the advance received and tap Cash / Bank / Card.", "Check the dark summary box, then tap Start rental.", "Tap Invoice → Print or Share on WhatsApp. An SMS is sent automatically if enabled."] },
  { t: "Return a bike", e: "↩️", steps: ["POS → ↩️ Return bike.", "Search by name, phone, NIC or plate and tap the rental (overdue ones show red).", "Type the odometer now — extra km are charged Rs.25/km automatically.", "Add fuel, damage or late fee, or a discount, if needed.", "Enter the money received now and the method.", "Tap Complete return. Fully paid → Completed; otherwise → Returned (balance due).", "Open the invoice to print or WhatsApp it. The bike plate goes to “inspection”."] },
  { t: "Extend a rental / take a payment", e: "⏱️", steps: ["POS → ⏱️ Extend / Pay and pick the rental.", "Use + / − to add days (each day adds the daily rate and 100 km).", "Optionally enter a payment received.", "Tap Extend, or Take payment to record money only."] },
  { t: "Edit a booking", e: "✏️", steps: ["Admin → Rentals. Use the tabs (All / Pending / Active / Returned) or search.", "Tap Edit. Change dates, bike, plate, odometer, charges or the paid amount.", "The live box shows total and balance before you save. Every change is saved in the Audit log."] },
  { t: "Prices, photos, discounts & plates", e: "🏷️", steps: ["Fleet & Workshop → Bikes & prices → Edit: change prices, deposit, stock, photo, or Discount %. The website updates instantly.", "Fleet & Workshop → Number plates: add each bike's plate, colour, odometer and insurance / licence dates.", "Job cards: record services and repairs. Spare parts: stock with low-stock warnings."] },
  { t: "Website content", e: "🌐", steps: ["Website: edit name, hero text and image, logo, phones, address, social links and the promo banner.", "Tap Save — the public site changes immediately."] },
  { t: "SMS messages", e: "💬", steps: ["SMS → Settings (admin): paste the Text.lk API token and Sender ID, tick Enable, then send a Test.", "SMS → Templates: edit wording. AUTO templates send by themselves after advance, handover, extension, payment and return.", "SMS → Send: choose Number(s), Active renters or All customers, pick a template (e.g. Poya wish) or type your own, check the preview, then Send.", "SMS → Log shows every message and whether it was sent."] },
  { t: "Give staff access", e: "🔐", steps: ["Staff & Access → Staff → + Add staff.", "Set name, username and password (min 8).", "Tick only the sections they need (e.g. POS + Rentals for a cashier).", "They sign in at /erp/login. Untick “Account active” to block someone instantly."] },
  { t: "Sell spare parts (item discounts)", e: "🛒", steps: ["Fleet & Workshop → Spare parts: set Buy price, Sell price and stock for each part.", "POS → 🛒 Parts sale: tap parts to add them to the cart.", "Use + / − for quantity. Type a discount per item and tap Rs / % to switch type.", "Pick payment method and tap Complete sale. Stock goes down and profit is recorded.", "See all sales in Finance → Parts sales."] },
  { t: "Daily profit / loss report", e: "📊", steps: ["Overview → Daily report.", "Tap Today, Yesterday, 7 days or 30 days, or pick dates.", "See rental income, parts sales, costs, expenses, workshop and Net profit / loss per day.", "Use Excel / CSV or Print / PDF to save it."] },
  { t: "Backup & restore", e: "💾", steps: ["Staff & Access → Backup & demo.", "Create backup now saves a copy in Cloudflare; Download backup file saves it to your device.", "Restore puts a backup back (a safety backup is taken first)."] },
  { t: "Testing with demo data", e: "🧪", steps: ["Staff & Access → Backup & demo → Load demo data.", "Try everything. Demo rows show a DEMO label.", "When finished, tap Delete demo data — only demo rows are removed."] },
];
export function Guide() {
  const [open, setOpen] = useState(0);
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-gradient-to-r from-brand-red to-red-800 p-5 text-white"><h2 className="text-xl font-extrabold">How to use the system</h2><p className="text-sm text-red-100">Short step-by-step guides. Works the same on phone and desktop.</p></div>
      {G.map((g, i) => <div key={g.t} className="overflow-hidden rounded-2xl border bg-white">
        <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center gap-3 p-4 text-left"><span className="text-2xl">{g.e}</span><b className="flex-1">{g.t}</b><span className="text-slate-400">{open === i ? "−" : "+"}</span></button>
        {open === i && <ol className="space-y-2 border-t px-4 py-3">{g.steps.map((s, k) => <li key={k} className="flex gap-3 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-red text-xs font-bold text-white">{k + 1}</span><span className="pt-0.5">{s}</span></li>)}</ol>}
      </div>)}
    </div>
  );
}
