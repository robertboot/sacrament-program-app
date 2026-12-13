import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Small header strip on the mobile shared agenda view. Anonymous
 * viewers (youth who scanned the QR) see just the label. Leaders who
 * followed "View shared" from the editor get a back link so they can
 * get out without the browser's back button.
 */
export function ShareHeader({
  kindLabel,
  backHref,
}: {
  kindLabel: string;
  backHref?: string | null;
}) {
  return (
    <div className="px-4 py-3 border-b bg-background flex items-center gap-3">
      {backHref && (
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          aria-label="Back to editor"
        >
          <ArrowLeft className="w-4 h-4" /> Editor
        </Link>
      )}
      <div className="text-sm font-semibold text-muted-foreground">
        {kindLabel} agenda
      </div>
    </div>
  );
}
