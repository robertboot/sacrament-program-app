import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CouncilEditor } from "./council-editor";
import { qrSvg } from "@/lib/qr";
import type {
  CouncilAgendaItem,
  CouncilMeeting,
  Hymn,
} from "@/lib/supabase/types";

type TempleEvent = { title: string; event_date: string | null };

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://sacrament-program-app.vercel.app";

export const metadata = { title: "Council agenda — Rota" };

export default async function CouncilEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Temple events for the BYC Notes panel: any upcoming event in the
  // next six months whose title or description mentions "temple."
  // Case-insensitive match covers "Youth Temple Trip", "Temple
  // Session", "Baptisms at the Temple", etc.
  const todayIso = new Date().toISOString().slice(0, 10);
  const sixMonthsOut = new Date();
  sixMonthsOut.setMonth(sixMonthsOut.getMonth() + 6);
  const sixMonthsOutIso = sixMonthsOut.toISOString().slice(0, 10);

  const [
    { data: profile },
    { data: meeting },
    { data: items },
    { data: hymns },
    { data: settings },
    { data: templeEvents },
  ] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase.from("council_meetings").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("council_agenda_items")
      .select("*")
      .eq("meeting_id", id)
      .order("position"),
    supabase
      .from("hymns")
      .select("id, number, title, hymnal, usage_tags, verse_note")
      .order("number"),
    supabase
      .from("app_settings")
      .select("branch_name")
      .eq("id", 1)
      .maybeSingle(),
    // Youth temple events only — require both "youth" and "temple" to
    // appear in the same field (title or description) so adult-only
    // temple sessions, temple-recommend-interview pushes, etc. don't
    // land on the BYC booklet. Catches "Youth Temple Trip", "Youth
    // Temple Baptisms", "Stake Youth Temple Night", etc.
    supabase
      .from("events")
      .select("title, description, event_date")
      .not("event_date", "is", null)
      .gte("event_date", todayIso)
      .lte("event_date", sixMonthsOutIso)
      .or(
        "and(title.ilike.%youth%,title.ilike.%temple%),and(description.ilike.%youth%,description.ilike.%temple%)",
      )
      .order("event_date", { ascending: true }),
  ]);
  if (profile?.role !== "bishopric") redirect("/home");
  if (!meeting) notFound();

  const branchName =
    (settings as { branch_name: string | null } | null)?.branch_name ??
    "Talladega";

  // BYC booklet carries a QR to the public share URL so youth can scan
  // rather than carry a paper copy. Branch Council doesn't get one — a
  // single-page agenda doesn't benefit.
  const m = meeting as CouncilMeeting;
  const shareUrl =
    m.kind === "byc" && m.share_token
      ? `${SITE_URL}/council/${m.share_token}`
      : null;
  const shareQrSvg = shareUrl ? await qrSvg(shareUrl, 140) : null;

  return (
    <CouncilEditor
      branchName={branchName}
      meeting={m}
      items={(items ?? []) as CouncilAgendaItem[]}
      hymns={(hymns ?? []) as Hymn[]}
      templeEvents={(templeEvents ?? []) as TempleEvent[]}
      shareQrSvg={shareQrSvg}
      shareUrl={shareUrl}
    />
  );
}
