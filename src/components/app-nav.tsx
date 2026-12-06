"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CalendarDays, Users, BookOpen, Settings, LogOut, Home, CalendarCheck } from "lucide-react";
import { BrandWordmark } from "@/components/brand-mark";
import type { UserRole } from "@/lib/supabase/types";

const ITEMS = [
  { href: "/home", label: "Home", icon: Home, bishopricOnly: false },
  // Planner is bishopric-only — choristers reach the current Sunday's
  // program from Home ("public program" / "conductor program" buttons)
  // and don't need the full upcoming-Sundays list.
  { href: "/", label: "Planner", icon: CalendarDays, bishopricOnly: true },
  { href: "/speakers", label: "Speakers", icon: Users, bishopricOnly: true },
  { href: "/topics", label: "Topics", icon: BookOpen, bishopricOnly: true },
  { href: "/events", label: "Calendar", icon: CalendarDays, bishopricOnly: true },
  // "Meetings" covers both the booking surface (/calendar) and
  // councils (/councils). A segmented toggle at the top of either
  // page lets the leader swap between them without going back to the
  // nav, so Councils no longer needs a separate top-level entry.
  { href: "/calendar", label: "Meetings", icon: CalendarCheck, bishopricOnly: true },
  { href: "/settings", label: "Settings", icon: Settings, bishopricOnly: true },
];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AppNav({ role, fullName }: { role: UserRole; fullName: string }) {
  const path = usePathname();
  const router = useRouter();

  // The program preview page has its own focused header (Edit / Print / Done).
  // Hide the global chrome there so the bulletin gets the full screen.
  if (path && /^\/programs\/[^/]+\/view$/.test(path)) return null;

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  const visibleItems = ITEMS.filter((i) => role === "bishopric" || !i.bishopricOnly);

  return (
    <header className="sticky top-0 bg-primary text-primary-foreground z-30 shadow-sm">
      <div
        className="mx-auto max-w-5xl px-4 h-14 flex items-center gap-2"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <Link href="/" className="flex items-center text-primary-foreground">
          <BrandWordmark className="text-primary-foreground" />
        </Link>
        <nav className="hidden md:flex items-center gap-1 ml-6 flex-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = path === item.href || (item.href !== "/" && path.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm transition-colors",
                  active
                    ? "bg-white/15 text-primary-foreground"
                    : "text-primary-foreground/80 hover:bg-white/10 hover:text-primary-foreground",
                )}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          {/* Mobile-only quick links. Desktop already shows them as
              pills in the main nav above, so hide them there to avoid
              duplication. */}
          {role === "bishopric" && (
            <>
              <Link
                href="/events"
                aria-label="Calendar"
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-primary-foreground/90 hover:bg-white/10 hover:text-primary-foreground"
              >
                <CalendarDays className="w-5 h-5" />
              </Link>
              <Link
                href="/settings"
                aria-label="Settings"
                className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-primary-foreground/90 hover:bg-white/10 hover:text-primary-foreground"
              >
                <Settings className="w-5 h-5" />
              </Link>
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "text-primary-foreground hover:bg-white/10 hover:text-primary-foreground",
              )}
            >
              <span className="hidden md:inline">{fullName}</span>
              <span
                className="md:hidden inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--brand-gold)] text-[var(--brand-gold-foreground)] text-xs font-semibold"
                aria-hidden
              >
                {initials(fullName)}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                {fullName} · {role === "bishopric" ? "Leadership" : "Chorister"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={signOut}>
                <LogOut className="w-4 h-4 mr-2" /> Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
