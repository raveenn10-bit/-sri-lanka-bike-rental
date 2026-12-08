import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLKR(amount: number): string {
  return `LKR ${new Intl.NumberFormat("en-LK").format(Math.round(amount))}`;
}

export function formatDateColombo(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("en-LK", {
      timeZone: "Asia/Colombo",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

/** Transparent cutout for built-in bike photos; uploaded images are used as-is. */
export const cutoutSrc = (url: string) => (url.startsWith("/images/bikes/") && !url.includes("-cutout") ? url.replace(".webp", "-cutout.webp") : url);
