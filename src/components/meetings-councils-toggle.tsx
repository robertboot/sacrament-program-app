"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, ClipboardList } from "lucide-react";

/**
 * Sub-navigation that sits inside the "Meetings" top-level tab.
 *
 * The owner wants both the booking surface (/calendar) and the council
 * agendas (/councils) living under one Meetings heading, so top-nav
 * dropped the standalone Councils entry. This segmented toggle renders
 * at the top of both pages, highlights the current tab, and lets the
 * leader jump between them without going back to the main nav.
 */
export function MeetingsCouncilsToggle() {
  const path = usePathname() ?? "";
  const onMeetings = path === "/calendar" || path.startsWith("/calendar/");
  const onCouncils = path === "/councils" || path.startsWith("/councils/");

  return (
    <div className="inline-flex rounded-md ring-1 ring-border p-0.5 bg-muted/50 no-print">
      <Link
        href="/calendar"
        className={`inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded ${
          onMeetings
            ? "bg-background shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
        aria-current={onMeetings ? "page" : undefined}
      >
        <CalendarCheck className="w-4 h-4" /> Meetings
      </Link>
      <Link
        href="/councils"
        className={`inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded ${
          onCouncils
            ? "bg-background shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        }`}
        aria-current={onCouncils ? "page" : undefined}
      >
        <ClipboardList className="w-4 h-4" /> Councils
      </Link>
    </div>
  );
}
