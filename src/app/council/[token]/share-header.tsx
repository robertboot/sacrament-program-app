"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/**
 * Small header strip on the mobile shared agenda view.
 *
 * - Anonymous viewers (youth who scanned the QR) see just the label.
 * - Signed-in viewers get a Back control. First tries router.back() so
 *   same-tab navs feel native; if the tab has no history (opened fresh
 *   via `target="_blank"` from a stale cached editor page) we fall back
 *   to the councils dashboard so the leader isn't stranded.
 */
export function ShareHeader({
  kindLabel,
  canGoBack,
}: {
  kindLabel: string;
  canGoBack: boolean;
}) {
  const router = useRouter();
  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/councils");
    }
  }
  return (
    <div className="px-4 py-3 border-b bg-background flex items-center gap-3">
      {canGoBack && (
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      )}
      <div className="text-sm font-semibold text-muted-foreground">
        {kindLabel} agenda
      </div>
    </div>
  );
}
