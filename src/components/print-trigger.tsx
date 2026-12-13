"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";
import { toast } from "sonner";
import type { ComponentProps } from "react";

/**
 * Print entry point for every printable surface in the app.
 *
 *   * If `pdfPath` is provided (the normal case now), the button
 *     fetches a server-rendered PDF from /api/pdf, then shares the
 *     resulting file via the Web Share API. iOS's share sheet treats
 *     a File share differently from a URL share — Print and Save to
 *     Files sit at the top of the sheet with native AirPrint. Works
 *     inside the installed PWA where window.print() silently fails.
 *   * Without `pdfPath` (desktop / legacy callers), falls back to
 *     plain `window.print()`.
 *
 * The PDF is generated server-side by Puppeteer against the same route
 * the user is viewing, so what comes out matches the on-screen preview
 * exactly — @page rules, print-only sections, the whole print CSS.
 */
export function PrintTrigger({
  label = "Print",
  variant = "default",
  size = "default",
  className,
  pdfPath,
}: {
  label?: string;
  variant?: ComponentProps<typeof Button>["variant"];
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
  /** Path to render as PDF (e.g. "/programs/abc/view"). When set, the
   *  button generates a PDF and shares it; when omitted, it calls
   *  window.print() directly like the old button. */
  pdfPath?: string;
}) {
  const [pending, setPending] = useState(false);
  const [canShareFile, setCanShareFile] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof navigator === "undefined") return;
    // navigator.canShare with a probe File tells us whether the share
    // sheet will actually accept files on this device.
    const canShare =
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function";
    if (!canShare) {
      setCanShareFile(false);
      return;
    }
    try {
      const probe = new File(["x"], "probe.pdf", { type: "application/pdf" });
      setCanShareFile(navigator.canShare({ files: [probe] }));
    } catch {
      setCanShareFile(false);
    }
  }, []);

  async function onPrint() {
    // No PDF route configured → stay on the window.print() path so we
    // don't regress callers that haven't passed pdfPath yet.
    if (!pdfPath) {
      try {
        window.print();
      } catch {
        // nothing more to do
      }
      return;
    }
    setPending(true);
    try {
      const r = await fetch(
        `/api/pdf?path=${encodeURIComponent(pdfPath)}`,
        { cache: "no-store" },
      );
      if (!r.ok) {
        const body = await r.text().catch(() => "");
        throw new Error(body || `PDF server returned ${r.status}`);
      }
      const blob = await r.blob();
      const file = new File([blob], suggestedFilename(pdfPath), {
        type: "application/pdf",
      });
      if (canShareFile) {
        try {
          await navigator.share({
            files: [file],
            title: suggestedFilename(pdfPath),
          });
          return;
        } catch {
          // user cancelled share, or share threw — fall through to
          // the open-in-new-tab fallback below
        }
      }
      // Fallback: open the blob in a new tab so the user can print or
      // save from their browser's PDF viewer.
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      // Revoke later so the tab has time to load it.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      toast.error(`Couldn’t generate PDF: ${msg}`);
    } finally {
      setPending(false);
    }
  }

  return (
    <Button
      onClick={onPrint}
      variant={variant}
      size={size}
      className={className}
      disabled={pending}
    >
      <Printer className="w-4 h-4" />
      {pending ? "Preparing PDF…" : label}
    </Button>
  );
}

function suggestedFilename(path: string): string {
  const slug = path
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase();
  return `${slug || "rota"}.pdf`;
}
