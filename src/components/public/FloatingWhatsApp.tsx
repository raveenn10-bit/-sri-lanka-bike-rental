"use client";
import { useSite } from "@/components/public/SiteContext";

export function WhatsAppIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden="true">
      <path d="M16.004 3C9.375 3 4 8.373 4 15c0 2.385.697 4.61 1.898 6.483L4.06 28.94l7.64-1.8A11.94 11.94 0 0 0 16.004 27C22.63 27 28 21.627 28 15S22.63 3 16.004 3Zm0 21.8c-1.86 0-3.6-.52-5.08-1.42l-.36-.22-4.53 1.07 1.1-4.4-.24-.38A9.75 9.75 0 0 1 6.2 15c0-5.4 4.4-9.8 9.8-9.8s9.8 4.4 9.8 9.8-4.4 9.8-9.8 9.8Zm5.37-7.33c-.29-.15-1.73-.85-2-.95-.27-.1-.46-.15-.66.15-.2.29-.76.95-.93 1.14-.17.2-.34.22-.63.07-.29-.15-1.24-.46-2.36-1.46-.87-.78-1.46-1.74-1.63-2.03-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.2-.29.29-.49.1-.2.05-.37-.02-.51-.07-.15-.66-1.59-.9-2.18-.24-.57-.48-.49-.66-.5h-.56c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.44s1.05 2.83 1.19 3.02c.15.2 2.06 3.14 4.99 4.4.7.3 1.24.48 1.67.62.7.22 1.34.19 1.84.12.56-.08 1.73-.71 1.97-1.39.24-.68.24-1.27.17-1.39-.07-.12-.27-.2-.56-.34Z" />
    </svg>
  );
}

export function FloatingWhatsApp() {
  const BUSINESS_INFO = useSite();
  return (
    <a href={BUSINESS_INFO.whatsappUrl} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"
      className="group fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] p-3.5 text-white shadow-[0_8px_24px_rgba(37,211,102,0.45)] transition hover:scale-105 hover:bg-[#1ebe5a] focus:outline-none focus:ring-4 focus:ring-[#25D366]/40 sm:px-5">
      <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#25D366] opacity-40 motion-reduce:animate-none" />
      <span className="absolute -inset-1.5 -z-20 animate-pulse rounded-full bg-[#25D366]/25 motion-reduce:animate-none" />
      <WhatsAppIcon className="h-7 w-7" />
      <span className="hidden text-sm font-extrabold sm:inline">WhatsApp Us</span>
    </a>
  );
}
