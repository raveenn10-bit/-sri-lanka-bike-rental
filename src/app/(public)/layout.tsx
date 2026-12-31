import { getContent } from "@/lib/content";
import { Navbar } from "@/components/public/Navbar";
import { Footer } from "@/components/public/Footer";
import { FloatingWhatsApp } from "@/components/public/FloatingWhatsApp";
import { SiteProvider } from "@/components/public/SiteContext";
import { getSite } from "@/lib/site";
import { Analytics } from "@/components/public/Analytics";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  const { plans, kms, guides, text } = await getContent();
  return (
    <SiteProvider value={site}>
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer info={site} plan={plans[0]} plansText={text("{plans}")} kms={kms} guides={guides.map(({ slug, title }) => ({ slug, title }))} />
        <FloatingWhatsApp />
        <Analytics />
      </div>
    </SiteProvider>
  );
}
