import Link from "next/link";
export function AdminShell({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b bg-brand-charcoal text-white print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3">
          <span className="mr-3 font-extrabold">SLBR <span className="text-brand-red">Admin</span></span>
          {[["/admin", "Dashboard"], ["/admin/bookings", "Bookings & Invoices"], ["/admin/members", "Members"], ["/pos", "POS"]].map(([h, l]) =>
            <Link key={h} href={h} className="rounded-lg px-3 py-1.5 text-xs font-bold hover:bg-white/10">{l}</Link>)}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6"><h1 className="mb-4 text-2xl font-extrabold text-brand-charcoal print:hidden">{title}</h1>{children}</main>
    </div>
  );
}
