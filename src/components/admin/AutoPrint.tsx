"use client";
import { useEffect } from "react";
/** Prints once all images on the page have loaded. */
export function AutoPrint() {
  useEffect(() => {
    const imgs = Array.from(document.images);
    Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))).then(() => setTimeout(() => window.print(), 300));
  }, []);
  return null;
}
