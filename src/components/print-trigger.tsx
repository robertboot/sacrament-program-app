"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import type { ComponentProps } from "react";

/**
 * Printing out of an iOS home-screen PWA is a mess:
 *
 *   * Scripted `window.print()` from standalone mode is silently
 *     refused.
 *   * `<a target="_blank">` with a same-origin href doesn't escape to
 *     Safari — iOS opens a short-lived in-PWA modal and dismisses it,
 *     which is what the owner kept seeing as "screen goes blank then
 *     comes back."
 *
 * What actually works is the iOS share sheet, which every PWA can
 * invoke via `navigator.share`. The share sheet includes both Print
 * (AirPrint) and Open in Safari, so one tap on Print prints, and the
 * user never has to leave the app.
 *
 * On a regular (non-PWA) browser we keep the direct `window.print()`
 * path — no share sheet needed there, and the extra UI would be noise.
 */
export function PrintTrigger({
  label = "Print",
  variant = "default",
  size = "default",
  className,
}: {
  label?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
}) {
  const [canShare, setCanShare] = useState(false);
  const [isStandalone, setStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    setStandalone(
      nav.standalone === true ||
        window.matchMedia?.("(display-mode: standalone)")?.matches ||
        false,
    );
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  async function onPrint() {
    // In the installed PWA, prefer the system share sheet — it's the
    // only path on iOS that reliably reaches AirPrint from standalone
    // mode. Fall back to window.print() if the browser doesn't expose
    // navigator.share, and on the regular browser skip the share
    // detour entirely.
    if (isStandalone && canShare) {
      try {
        await navigator.share({
          title: document.title,
          url: window.location.href,
        });
        return;
      } catch {
        // User cancelled the share sheet, or share threw — fall through
        // to window.print() as a best-effort last resort.
      }
    }
    try {
      window.print();
    } catch {
      // Nothing more we can do from client code.
    }
  }

  // In standalone mode the button label ends up driving a Safari
  // handoff, not a direct print — make that honest so the first tap
  // isn't confusing. On the regular browser (desktop Safari / Chrome
  // / iPhone Safari outside the PWA) it's still a plain Print.
  const buttonLabel =
    isStandalone && canShare ? `${label} (opens Safari)` : label;

  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <Button
        onClick={onPrint}
        variant={variant}
        size={size}
        className={className}
      >
        <Printer className="w-4 h-4" />
        {buttonLabel}
      </Button>
      {isStandalone && canShare && (
        // The Web Share API share sheet iOS pops here deliberately
        // omits Print (it's a system action, not a share target), so
        // the reliable path is Open in Safari → Safari's own Share
        // button → Print. Spell it out so the owner doesn't keep
        // hunting for Print in this sheet.
        <p className="text-[10px] text-muted-foreground max-w-[16rem] leading-tight no-print">
          Share menu opens — tap <strong>Open in Safari</strong>, then
          hit Print from Safari’s toolbar. iOS doesn’t let web apps
          print directly.
        </p>
      )}
    </div>
  );
}
