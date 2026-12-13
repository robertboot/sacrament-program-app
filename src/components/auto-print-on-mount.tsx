"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";

/**
 * When a page carries `?autoprint=1` (handed over from PrintTrigger
 * running inside an installed PWA), surface a prominent tap-to-print
 * banner at the top of the viewport. We can't call `window.print()`
 * programmatically on load — iOS Safari requires a user gesture or
 * silently refuses — so we invite the gesture explicitly. One tap on
 * the banner fires the print dialog, which iOS honors because the
 * call came from a click handler the user triggered.
 *
 * On the regular browser the banner is still harmless: the user can
 * ignore it, and the toolbar's own Print button still works the
 * desktop way.
 */
export function AutoPrintOnMount() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("autoprint") === "1") setShow(true);
  }, []);

  if (!show) return null;

  return (
    <div className="no-print sticky top-0 z-40 bg-primary text-primary-foreground px-4 py-3 flex items-center gap-3 shadow-md">
      <Printer className="w-5 h-5 shrink-0" />
      <div className="flex-1 min-w-0 text-sm">
        <div className="font-semibold">Ready to print</div>
        <div className="text-primary-foreground/80 text-xs">
          Tap Print below — iOS will show the system print dialog.
        </div>
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 bg-[var(--brand-gold)] text-[var(--brand-gold-foreground)] font-semibold text-sm px-3 py-1.5 rounded-md hover:opacity-90"
      >
        <Printer className="w-4 h-4" /> Print
      </button>
      <button
        type="button"
        onClick={() => setShow(false)}
        aria-label="Dismiss"
        className="text-primary-foreground/70 hover:text-primary-foreground text-xl leading-none px-1"
      >
        ×
      </button>
    </div>
  );
}
