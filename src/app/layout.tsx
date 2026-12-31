import { JsonLd, businessJsonLd } from "@/lib/seo";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Sinhala } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { BUSINESS_INFO } from "@/lib/constants/business";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const sinhala = Noto_Sans_Sinhala({
  subsets: ["sinhala"],
  variable: "--font-sinhala",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://srilankabikerentals.lk";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sri Lanka Bike Rentals | Scooter & Motorbike Hire in Colombo",
    template: `%s | ${BUSINESS_INFO.name}`,
  },
  description:
    "Rent a scooter or motorcycle in Maharagama, Pannipitiya & Colombo, Sri Lanka. Honda Dio, TVS Ntorq, Pulsar 150, Yamaha FZ from Rs. 2,500/day — bike hire for tourists and locals. Free helmet. Book on WhatsApp 077 457 8474.",
  keywords: [
    "bike rental Sri Lanka", "bike rental Colombo", "scooter rental Colombo", "bike rent Maharagama", "bike rental Pannipitiya", "scooter rent Sri Lanka",
    "motorcycle rental Sri Lanka", "Honda Dio rent", "monthly bike rental Sri Lanka", "bike hire for tourists Sri Lanka", "rent a bike Kottawa", "rent a bike Nugegoda",
    "බයික් කුලියට", "බයික් රෙන්ට් මහරගම", "ස්කූටර් කුලියට කොළඹ",
  ],
  applicationName: BUSINESS_INFO.name,
  category: "travel",
  manifest: "/manifest.json",
  icons: { icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icons/icon-48.png", sizes: "48x48", type: "image/png" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
  openGraph: {
    type: "website", locale: "en_LK", siteName: BUSINESS_INFO.name, url: "/",
    title: "Bike & Scooter Rental in Colombo / Maharagama — Sri Lanka Bike Rentals",
    description: "Scooter and motorcycle rentals from Rs. 2,500/day. Free helmet. Pannipitiya, Colombo.",
    images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: "Sri Lanka Bike Rentals — scooter & motorcycle rental in Colombo" }],
  },
  twitter: { card: "summary_large_image", title: "Bike Rental Colombo & Maharagama | Sri Lanka Bike Rentals", description: "Scooter & motorcycle rental from Rs. 2,500/day. Free helmet.", images: ["/images/og-image.jpg"] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  alternates: { canonical: "/" },
  other: { "geo.region": "LK-11", "geo.placename": "Pannipitiya, Colombo, Sri Lanka" },
};

export const viewport: Viewport = {
  themeColor: "#DC2626",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${jakarta.variable} ${sinhala.variable}`}>
      <body className="min-h-screen bg-white font-sans text-brand-charcoal antialiased">
        {/* A page kept from before an update asks for files that no longer exist: load the current page once. */}
        <script dangerouslySetInnerHTML={{ __html: `addEventListener("error",function(e){var t=e.target,u=t&&(t.src||t.href);if(!u||String(u).indexOf("/_next/static/")<0)return;try{var k="slbr-reload",n=Date.now();if(n-(+sessionStorage.getItem(k)||0)<60000)return;sessionStorage.setItem(k,n);location.reload()}catch(_){}} ,true)` }} />
        <JsonLd data={businessJsonLd()} />
        <AppProviders>{children}</AppProviders>
        {/* New Year 2027 fireworks: 1 Jan 2027, 00:00 to 18:00 only. */}
        <script async src="/newyear-2027.js" data-tz="+05:30" data-colors="#ffd166,#ff7a3d,#5ee6a8,#4cc9f0,#ff5d73" />
      </body>
    </html>
  );
}
