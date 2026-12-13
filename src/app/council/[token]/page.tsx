import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/server";
import { CouncilRender } from "@/components/council-render";
import { CouncilPrintStyles } from "@/components/council-print-styles";
import { ShareHeader } from "./share-header";
import { qrSvg } from "@/lib/qr";
import type {
  CouncilAgendaItem,
  CouncilMeeting,
  Hymn,
} from "@/lib/supabase/types";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://sacrament-program-app.vercel.app";

export const metadata = {
  title: "Council agenda",
  robots: { index: false, follow: false },
};

// The share URL is anon-accessible (same model as /p/<token> for the
// sacrament bulletin). We use the service client because there's no
// anon RLS policy on council_meetings — the token itself is the gate.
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

  // Temple-mentioning events in the next 6 months, used only on the
  // BYC booklet's Notes panel.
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

  // Same QR as the editor's preview: BYC only (see councils/[id]/page.tsx).
  const shareUrl =
    m.kind === "byc" ? `${SITE_URL}/council/${m.share_token}` : null;
  const shareQrSvg = shareUrl ? await qrSvg(shareUrl, 140) : null;

  return (
    <>
      <CouncilPrintStyles kind={m.kind} />
      <ShareHeader kindLabel={m.kind === "branch_council" ? "Branch Council" : "BYC"} />
      <CouncilRender
        branchName={branchName}
        meeting={m}
        items={(items ?? []) as CouncilAgendaItem[]}
        hymn={(hymn as Hymn | null) ?? null}
        templeEvents={(templeEvents ?? []) as Array<{ title: string; event_date: string | null }>}
        shareQrSvg={shareQrSvg}
        shareUrl={shareUrl}
      />
    </>
  );
}
