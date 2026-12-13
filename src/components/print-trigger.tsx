"use client";

import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

/**
 * Two code paths because iOS Safari can't be trusted to print from a
 * home-screen PWA:
 *
 *   * Regular browser (desktop Safari / Chrome / Firefox, or iPhone
 *     Safari): render a plain button → window.print() on click.
 *   * Installed PWA (standalone mode on iOS or Android): render an
 *     anchor <a target="_blank" href="?autoprint=1">. iOS allows
 *     anchor-based new-tab navigation from a PWA (unlike scripted
 *     window.open, which it often blocks). On the destination page
 *     AutoPrintOnMount watches for ?autoprint=1 and surfaces a big
 *     tap-to-print banner — programmatic window.print() in a load
 *     effect is blocked by iOS, but a tap on that banner counts as
 *     a user gesture and fires the print dialog.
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
  const [isStandalone, setStandalone] = useState(false);
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const standalone =
      nav.standalone === true ||
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      false;
    setStandalone(standalone);
    if (standalone) {
      const url = new URL(window.location.href);
      url.searchParams.set("autoprint", "1");
      setHref(url.toString());
    }
  }, []);

  if (isStandalone && href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={cn(buttonVariants({ variant, size }), className)}
      >
        <Printer className="w-4 h-4" />
        {label}
      </a>
    );
  }

  return (
    <Button
      onClick={() => window.print()}
      variant={variant}
      size={size}
      className={className}
    >
      <Printer className="w-4 h-4" />
      {label}
    </Button>
  );
}
