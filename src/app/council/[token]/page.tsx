import { notFound } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { CouncilMobile } from "@/components/council-mobile";
import { ShareHeader } from "./share-header";
import type {
  CouncilAgendaItem,
  CouncilMeeting,
  Hymn,
} from "@/lib/supabase/types";

export const metadata = {
  title: "Council agenda",
  robots: { index: false, follow: false },
};

// Anon-accessible by share_token (same model as /p/<token> for the
// sacrament bulletin) — the token itself is the gate, so we use the
// service client.
//
// This route is the target of the BYC booklet's QR code; it is a
// mobile read-out and not meant to be printed. Leaders print the
// folded booklet from the editor instead (which uses CouncilRender +
// /api/pdf).
export default async function PublicCouncilPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const sb = createServiceClient();

  const { data: meeting } = await sb
    .from("council_meetings")
    .select("*")
    .eq("share_token", token)
    .maybeSingle();
  if (!meeting) notFound();

  const m = meeting as CouncilMeeting;

  const todayIso = new Date().toISOString().slice(0, 10);
  const sixMonthsOut = new Date();
  sixMonthsOut.setMonth(sixMonthsOut.getMonth() + 6);
  const sixMonthsOutIso = sixMonthsOut.toISOString().slice(0, 10);

  const [
    { data: items },
    { data: settings },
    { data: hymn },
    { data: templeEvents },
  ] = await Promise.all([
    sb
      .from("council_agenda_items")
      .select("*")
      .eq("meeting_id", m.id)
      .order("position"),
    sb
      .from("app_settings")
      .select("branch_name")
      .eq("id", 1)
      .maybeSingle(),
    m.opening_hymn_id
      ? sb
          .from("hymns")
          .select("id, number, title, hymnal, usage_tags, verse_note")
          .eq("id", m.opening_hymn_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    // Youth temple events only (see councils/[id]/page.tsx for the
    // same filter + rationale).
    sb
      .from("events")
      .select("title, event_date")
      .not("event_date", "is", null)
      .gte("event_date", todayIso)
      .lte("event_date", sixMonthsOutIso)
      .or(
        "and(title.ilike.%youth%,title.ilike.%temple%),and(description.ilike.%youth%,description.ilike.%temple%)",
      )
      .order("event_date", { ascending: true }),
  ]);

  const branchName =
    (settings as { branch_name: string | null } | null)?.branch_name ??
    "Talladega";

  // Leaders who followed "View shared" from the editor get a back
  // link so they aren't trapped on the mobile view. Anonymous youth
  // who scanned the booklet QR see just the kind label.
  // getClaims() is a local JWT verify — no extra round-trip — and
  // the token itself still gates data access, so this is purely a
  // UI nicety.
  const authed = await createClient();
  const { data: claimsData } = await authed.auth.getClaims();
  const backHref = claimsData?.claims?.sub ? `/councils/${m.id}` : null;

  return (
    <>
      <ShareHeader
        kindLabel={m.kind === "branch_council" ? "Branch Council" : "BYC"}
        backHref={backHref}
      />
      <CouncilMobile
        branchName={branchName}
        meeting={m}
        items={(items ?? []) as CouncilAgendaItem[]}
        hymn={(hymn as Hymn | null) ?? null}
        templeEvents={(templeEvents ?? []) as Array<{ title: string; event_date: string | null }>}
      />
    </>
  );
}
