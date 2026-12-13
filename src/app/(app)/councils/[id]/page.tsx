import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CouncilEditor } from "./council-editor";
import type {
  CouncilAgendaItem,
  CouncilMeeting,
  Hymn,
} from "@/lib/supabase/types";

type TempleEvent = { title: string; event_date: string | null };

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
    supabase
      .from("events")
      .select("title, description, event_date")
      .not("event_date", "is", null)
      .gte("event_date", todayIso)
      .lte("event_date", sixMonthsOutIso)
      .or("title.ilike.%temple%,description.ilike.%temple%")
      .order("event_date", { ascending: true }),
  ]);
  if (profile?.role !== "bishopric") redirect("/home");
  if (!meeting) notFound();

  const branchName =
    (settings as { branch_name: string | null } | null)?.branch_name ??
    "Talladega";

  return (
    <CouncilEditor
      branchName={branchName}
      meeting={meeting as CouncilMeeting}
      items={(items ?? []) as CouncilAgendaItem[]}
      hymns={(hymns ?? []) as Hymn[]}
      templeEvents={(templeEvents ?? []) as TempleEvent[]}
    />
  );
}
