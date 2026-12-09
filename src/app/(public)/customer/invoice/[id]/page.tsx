import { redirect, notFound } from "next/navigation";
import { getCustomer } from "@/lib/auth/customer";
import { cfEnv } from "@/lib/cf";
import InvoicePage from "@/app/admin/invoice/[id]/page";
export const dynamic = "force-dynamic";
// Customers can only open invoices for their own bookings.
export default async function CustomerInvoice({ params }: { params: Promise<{ id: string }> }) {
  const me = await getCustomer(); if (!me) redirect("/customer/login");
  const { id } = await params; const { DB } = await cfEnv(); if (!DB) notFound();
  const own = (await DB.prepare("SELECT id FROM bookings WHERE id=? AND ((customer_nic=? AND customer_nic IS NOT NULL) OR customer_phone=?)").bind(id, me.nic, me.phone).all()).results[0];
  if (!own) notFound();
  return <InvoicePage params={params} searchParams={Promise.resolve({})} />;
}
