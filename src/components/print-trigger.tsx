"use client";

import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import type { ComponentProps } from "react";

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
  return (
    <Button
      onClick={handlePrintClick}
      variant={variant}
      size={size}
      className={className}
    >
      <Printer className="w-4 h-4" />
      {label}
    </Button>
  );
}

/**
 * iOS Safari in standalone (installed-PWA) mode silently refuses
 * `window.print()` — the button looks tapped and nothing happens.
 * Workaround: hand off to Safari by opening the same URL in a new
 * tab with ?autoprint=1, which the destination page honors by
 * firing print() on load (see auto-print handler in view/page.tsx
 * and p/_lib/render-published.tsx).
 */
function handlePrintClick() {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    nav.standalone === true ||
    window.matchMedia?.("(display-mode: standalone)")?.matches;
  if (isStandalone) {
    const url = new URL(window.location.href);
    url.searchParams.set("autoprint", "1");
    window.open(url.toString(), "_blank");
    return;
  }
  window.print();
}
