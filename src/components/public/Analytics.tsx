"use client";
import Script from "next/script";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/track";

const GA_ID = process.env.NEXT_PUBLIC_GA_ID; // set in Cloudflare build variables to enable GA4; nothing loads without it

export function Analytics() {
  const path = usePathname();
  useEffect(() => {
    const m = path?.match(/^\/bikes\/([^/]+)$/); if (m) track("view_bike", { bike: m[1] }, `view_bike:${m[1]}`);
  }, [path]);
  useEffect(() => {
    if (!GA_ID) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement)?.closest?.("a"); const href = a?.getAttribute("href") || ""; if (!href) return;
      const where = location.pathname;
      if (href.startsWith("tel:")) track("phone_click", { page: where });
      else if (/wa\.me|whatsapp/i.test(href)) track("whatsapp_click", { page: where });
      else if (/maps\.google|google\.[a-z.]+\/maps|share\.google|goo\.gl\/maps/i.test(href)) track("maps_click", { page: where });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  if (!GA_ID) return null;
  return <>
    <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
    <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}</Script>
  </>;
}
