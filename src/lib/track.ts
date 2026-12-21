// Privacy-safe analytics: event names + non-personal params only (never names, phones, NIC, documents or booking details).
type Params = Record<string, string | number | undefined>;
declare global { interface Window { gtag?: (...a: unknown[]) => void; __slbrSent?: Set<string> } }
export function track(event: string, params: Params = {}, onceKey?: string) {
  if (typeof window === "undefined" || !window.gtag) return;
  if (onceKey) { window.__slbrSent ||= new Set(); if (window.__slbrSent.has(onceKey)) return; window.__slbrSent.add(onceKey); }
  window.gtag("event", event, params);
}
