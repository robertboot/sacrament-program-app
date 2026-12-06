"use client";

import { useEffect } from "react";

/**
 * Fires `window.print()` once after mount when the page's URL carries
 * `?autoprint=1`. Companion to `PrintTrigger`'s PWA fallback: tapping
 * Print inside an installed iOS PWA opens the same URL in Safari with
 * this flag; the fresh Safari page then auto-opens the print dialog,
 * so the leader lands on "Printing…" in one hop instead of two.
 *
 * The small delay lets the print styles and any @page rules settle
 * before Safari captures the layout.
 */
export function AutoPrintOnMount() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("autoprint") !== "1") return;
    const t = setTimeout(() => {
      try {
        window.print();
      } catch {
        // Nothing to do — Safari will have popped up with the page on
        // screen so the user can tap Share → Print manually.
      }
    }, 400);
    return () => clearTimeout(t);
  }, []);
  return null;
}
