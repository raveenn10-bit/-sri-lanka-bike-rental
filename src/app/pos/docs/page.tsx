import { notFound } from "next/navigation";
import { cfEnv } from "@/lib/cf";
import { can } from "@/lib/auth/requireAdmin";
import { AutoPrint } from "@/components/admin/AutoPrint";
import { PrintButton, BackButton } from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";
type C = { id: string; full_name: string; nic: string | null; phone: string; address: string | null; id_front_key: string | null; id_back_key: string | null; licence_key: string | null; licence_back_key: string | null; bill_key: string | null; guarantor_id_front_key: string | null; guarantor_id_back_key: string | null; guarantor_name: string | null; guarantor_nic: string | null; guarantor_phone: string | null };
const DOCS = [["id_front_key", "NIC / Passport — Front"], ["id_back_key", "NIC — Back"], ["licence_key", "Driving Licence — Front"], ["licence_back_key", "Driving Licence — Back"], ["bill_key", "Utility Bill / Paysheet"], ["guarantor_id_front_key", "Guarantor ID — Front"], ["guarantor_id_back_key", "Guarantor ID — Back"]] as const;

// Print-ready A4 sheet of a customer's uploaded ID documents (?customer=ID or ?booking=ID)
export default async function PrintDocs({ searchParams }: { searchParams: Promise<{ customer?: string; booking?: string; auto?: string }> }) {
  if (!(await can("pos")) && !(await can("customers"))) notFound();
  const sp = await searchParams; const { DB } = await cfEnv(); if (!DB) notFound();
  const c = sp.customer
    ? (await DB.prepare("SELECT * FROM customers WHERE id=?").bind(sp.customer).all<C>()).results[0]
    : (await DB.prepare("SELECT c.* FROM customers c JOIN bookings b ON ((c.nic=b.customer_nic AND c.nic IS NOT NULL) OR c.phone=b.customer_phone) WHERE b.id=? LIMIT 1").bind(sp.booking ?? "").all<C>()).results[0];
  if (!c) return <div className="p-8 text-center"><p className="font-bold">No customer profile found for this rental.</p><p className="text-sm text-slate-500">Add the customer (with documents) under Customers first.</p><BackButton /></div>;
  const docs = DOCS.filter(([k]) => c[k]);
  const src = (k: string) => `/api/admin/doc?key=${encodeURIComponent(k)}`;
  return (
    <div className="min-h-screen bg-slate-200 py-6 print:bg-white print:py-0">
      <style>{`@page{size:A4;margin:10mm}@media print{.sheet{box-shadow:none!important;margin:0!important;width:auto!important}}`}</style>
      {sp.auto && docs.length > 0 && <AutoPrint />}
      <div className="mx-auto mb-4 flex max-w-[210mm] gap-2 px-2 print:hidden"><BackButton /><PrintButton /></div>
      <article className="sheet mx-auto w-[210mm] max-w-full bg-white p-[10mm] shadow-xl">
        <header className="mb-4 flex items-start justify-between border-b-2 border-brand-red pb-3 text-[10pt]">
          <div><p className="text-lg font-extrabold">Customer ID Documents</p><p className="text-slate-500">Sri Lanka Bike Rentals — EVOLUTION HOLDINGS (PRIVATE) LIMITED</p></div>
          <div className="text-right"><p className="font-bold">{c.full_name}</p><p>NIC: {c.nic || "—"} · {c.phone}</p>{c.guarantor_name && <p>Guarantor: <b>{c.guarantor_name}</b> · {c.guarantor_nic || "—"} · {c.guarantor_phone || "—"}</p>}<p className="text-slate-500">Printed {new Date().toLocaleString("en-LK", { timeZone: "Asia/Colombo" })}</p></div>
        </header>
        {!docs.length ? <p className="py-10 text-center text-slate-500">No documents uploaded for this customer yet.</p> :
          <div className="grid grid-cols-2 gap-4">{docs.map(([k, l]) => (
            <figure key={k} className="break-inside-avoid rounded-lg border p-2">
              <figcaption className="mb-1 text-[9pt] font-bold uppercase text-slate-500">{l}</figcaption>
              {String(c[k]).endsWith(".pdf") ? <a href={src(c[k]!)} target="_blank" rel="noreferrer" className="block py-10 text-center text-sm font-bold text-brand-red">PDF — open to print separately</a>
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={src(c[k]!)} alt={l} className="max-h-[78mm] w-full object-contain" />}
            </figure>))}</div>}
        <p className="mt-4 text-[8pt] text-slate-400">Confidential — for rental verification only.</p>
      </article>
    </div>
  );
}
