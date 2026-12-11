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
    default: `${BUSINESS_INFO.name} | Scooter & Motorcycle Rentals in Pannipitiya, Colombo`,
    template: `%s | ${BUSINESS_INFO.name}`,
  },
  description:
    "Explore Sri Lanka your way with flexible daily, weekly, and monthly scooter & motorcycle rentals in Pannipitiya, Colombo. Honda Dio, TVS Ntorq, Bajaj Pulsar 150, Yamaha FZ V2. One free helmet included.",
  keywords: [
    "Bike rentals Sri Lanka",
    "Scooter rental Colombo",
    "Motorcycle rental Pannipitiya",
    "Honda Dio rental Sri Lanka",
    "Monthly bike rental Sri Lanka",
    "Bike rental for tourists",
  ],
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_LK",
    siteName: BUSINESS_INFO.name,
    title: `${BUSINESS_INFO.name} — ${BUSINESS_INFO.tagline}`,
    description: BUSINESS_INFO.subTagline,
    images: [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: BUSINESS_INFO.name }],
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  themeColor: "#DC2626",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const localBusinessJsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: BUSINESS_INFO.name,
    url: siteUrl,
    telephone: BUSINESS_INFO.primaryPhone,
    email: BUSINESS_INFO.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: "572/4, Subhasadhaka Mawatha, Arawwala",
      addressLocality: "Pannipitiya",
      addressRegion: "Western Province",
      addressCountry: "LK",
    },
    openingHours: "Mo-Su 08:00-18:00",
    priceRange: "LKR 2000 - LKR 50000",
    sameAs: [BUSINESS_INFO.facebookUrl, BUSINESS_INFO.instagramUrl],
  };

  return (
    <html lang="en" className={`${jakarta.variable} ${sinhala.variable}`}>
      <body className="min-h-screen bg-white font-sans text-brand-charcoal antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
