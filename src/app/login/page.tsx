import Link from "next/link";
import { ShieldCheck, Boxes } from "lucide-react";
export default function StaffLogin() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-charcoal px-4">
      <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
        {[{ href: "/admin/login", t: "Admin Portal", d: "Owner / director controls", I: ShieldCheck }, { href: "/erp/login", t: "ERP & POS Portal", d: "Bookings, rentals, billing", I: Boxes }].map(({ href, t, d, I }) => (
          <Link key={href} href={href} className="rounded-3xl bg-white p-7 transition hover:-translate-y-1 hover:shadow-2xl">
            <I className="h-8 w-8 text-brand-red" /><h2 className="mt-3 text-lg font-extrabold text-brand-charcoal">{t}</h2><p className="text-xs text-slate-500">{d}</p>
          </Link>))}
      </div>
    </div>
  );
}
