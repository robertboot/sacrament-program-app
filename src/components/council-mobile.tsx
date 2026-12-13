import {
  bycStandardItems,
  formatDateTitle,
  formatShort,
  formatHymn,
  splitBullets,
  stripTrailingUnit,
  type CouncilTempleEvent,
} from "./council-render";
import type {
  CouncilAgendaItem,
  CouncilMeeting,
  Hymn,
} from "@/lib/supabase/types";

/**
 * Mobile-first read-only council agenda, used at /council/[token]. The
 * share link is almost always scanned (via the booklet's QR) and opened
 * on a phone, so this view is a single scrolling column with large
 * tap-friendly type — nothing to print. Blank-line placeholders from the
 * print booklet (ruled "Notes" / "Assignments" panels, underscore
 * fill-in blanks, watermarks) are intentionally omitted.
 *
 * The matching booklet layout for paper still lives in CouncilRender and
 * is what the editor preview + /api/pdf render.
 */
export function CouncilMobile({
  branchName,
  meeting,
  items,
  hymn,
  templeEvents = [],
}: {
  branchName: string;
  meeting: CouncilMeeting;
  items: CouncilAgendaItem[];
  hymn: Hymn | null;
  templeEvents?: CouncilTempleEvent[];
}) {
  const unitName = stripTrailingUnit(branchName);
  const isBc = meeting.kind === "branch_council";
  const titleUnit = isBc ? "Branch Council" : "Branch Youth Council";
  const monthLabel = new Date(meeting.meeting_date + "T00:00:00").toLocaleDateString(
    "en-US",
    { month: "long" },
  );
  const activityDateLabel = meeting.activity_date
    ? formatShort(meeting.activity_date)
    : null;
  const themeLabel = meeting.theme?.trim() || null;
  const followUps = splitBullets(meeting.follow_up_text);
  const standard = isBc ? [] : bycStandardItems({ monthLabel, meeting });
  const hymnLine = isBc ? formatHymn(meeting.opening_hymn_text, hymn) : null;

  return (
    <article className="max-w-xl mx-auto px-4 py-6 text-[15px] leading-relaxed text-foreground">
      <header className="mb-5">
        <h1 className="text-2xl font-bold text-[#1e3a5f] leading-tight">
          {unitName} {titleUnit}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {formatDateTitle(meeting.meeting_date)}
        </p>
        {!isBc && (themeLabel || activityDateLabel) && (
          <p className="text-sm text-muted-foreground mt-1">
            {themeLabel && (
              <>
                {monthLabel} theme: <span className="font-medium">{themeLabel}</span>
              </>
            )}
            {themeLabel && activityDateLabel && " · "}
            {activityDateLabel && (
              <>
                Activity <span className="font-medium">{activityDateLabel}</span>
              </>
            )}
          </p>
        )}
      </header>

      <MobileSection title="Opening">
        <ul className="space-y-2">
          {isBc && (
            <li>
              <span className="font-semibold">Opening Hymn:</span> {hymnLine}
            </li>
          )}
          <li>
            <span className="font-semibold">Opening Prayer</span>
          </li>
          <li>Welcome — President Boot</li>
        </ul>
      </MobileSection>

      {followUps.length > 0 && (
        <MobileSection title="Follow-up">
          <ul className="space-y-1 list-disc pl-5">
            {followUps.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </MobileSection>
      )}

      {isBc ? (
        <MobileSection title="Branch Items">
          {items.length === 0 ? (
            <p className="text-muted-foreground italic">No items yet.</p>
          ) : (
            <ol className="space-y-3 list-decimal pl-5">
              {items.map((it) => (
                <AgendaRow key={it.id} title={it.title || "—"} subNote={it.sub_note} />
              ))}
            </ol>
          )}
        </MobileSection>
      ) : (
        <MobileSection title={`${monthLabel} Planning`}>
          <ol className="space-y-3 list-decimal pl-5">
            {standard.map((it, i) => (
              <AgendaRow key={`std-${i}`} title={it.title} subNote={it.sub_note} />
            ))}
            {items.map((it) => (
              <AgendaRow key={it.id} title={it.title || "—"} subNote={it.sub_note} />
            ))}
          </ol>
        </MobileSection>
      )}

      {!isBc && meeting.looking_ahead_text?.trim() && (
        <MobileSection title="Looking Ahead">
          <p className="whitespace-pre-wrap">{meeting.looking_ahead_text}</p>
        </MobileSection>
      )}

      <MobileSection title="Closing">
        <ul className="space-y-2">
          <li>Assignments recap</li>
          <li>
            <span className="font-semibold">Closing Prayer</span>
          </li>
        </ul>
      </MobileSection>

      {!isBc && templeEvents.length > 0 && (
        <MobileSection title="Upcoming youth temple trips">
          <ul className="space-y-1 list-disc pl-5">
            {templeEvents.map((t, i) => (
              <li key={`temple-${i}`}>
                <span className="font-medium">{t.title}</span>
                {t.event_date && (
                  <span className="text-muted-foreground">
                    {" "}
                    — {formatShort(t.event_date)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </MobileSection>
      )}
    </article>
  );
}

function MobileSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <h2 className="text-base font-bold text-[#1e3a5f] pb-1 border-b border-[#1e3a5f]/60">
        {title}
      </h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function AgendaRow({
  title,
  subNote,
}: {
  title: string;
  subNote: string | null;
}) {
  return (
    <li>
      <div className="font-medium">{title}</div>
      {subNote && (
        <div className="text-sm text-muted-foreground mt-0.5 whitespace-pre-wrap">
          {subNote}
        </div>
      )}
    </li>
  );
}
