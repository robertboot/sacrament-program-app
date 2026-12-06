// Hand-written types mirroring supabase/migrations/*.sql.
// Regenerate with `supabase gen types typescript` once you have the CLI linked
// to your project — until then, this keeps the app strongly typed.

export type UserRole = "bishopric" | "chorister";
export type BishopricPosition = "bishop" | "first_counselor" | "second_counselor";
export type SpeakerCategory = "first" | "second" | "concluding";
export type AssignmentSlot = "first" | "second" | "concluding";
export type AssignmentStatus =
  | "not_yet_asked"
  | "awaiting_confirmation"
  | "confirmed"
  | "declined";
export type ProgramStatus = "draft" | "published";
export type MeetingType =
  | "regular"
  | "fast_sunday"
  | "no_services"
  | "special_occasion";

/** One item in a special_occasion meeting's flexible program list.
 *  Kind drives the icon and the label prefix in the printed program. */
export type SpecialProgramItemKind = "speaker" | "musical_number" | "note";
export type SpecialProgramItem = {
  id: string;
  kind: SpecialProgramItemKind;
  title: string;
  subtitle: string;
};

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  bishopric_position: BishopricPosition | null;
  last_conducted_date: string | null;
  created_at: string;
  /** Hydrated from auth.users by the settings page; null if no real email
   *  is on file (placeholder accounts that haven't been claimed yet). */
  email?: string | null;
  /** Optional: only defined after the notifications migration is applied.
   *  When false the leader doesn't receive SMS-side notifications
   *  (in-app bell notifications are still delivered). */
  sms_notifications_enabled?: boolean;
};

export type NotificationType =
  | "speaker_confirmed"
  | "speaker_declined"
  | "speaker_silent"
  | "speaker_reminder_due"
  | "slot_needs_approval"
  | "program_published"
  | "meeting_booked";

export type BookableMeetingType =
  | "interview_30"
  | "interview_60"
  | "tithing_declaration";      // 15 min

export type MeetingBooking = {
  id: string;
  meeting_type: BookableMeetingType;
  start_at: string;  // ISO
  end_at: string;    // ISO
  member_name: string;
  member_email: string | null;
  member_phone: string | null;
  /** Optional freeform list of other people coming (spouse, child, etc.). */
  additional_attendees: string | null;
  status: "confirmed" | "cancelled";
  created_at: string;
};

export type CouncilKind = "branch_council" | "byc";
export type CouncilStatus = "draft" | "finalized";

export type CouncilNotesAnalysis = {
  transcription: string;
  action_items: string[];
  decisions: string[];
  processed_at: string;  // ISO
  model: string;
};

export type CouncilMeeting = {
  id: string;
  kind: CouncilKind;
  meeting_date: string;  // 'YYYY-MM-DD'
  opening_hymn_id: number | null;
  opening_hymn_text: string | null;
  theme: string | null;
  theme_scripture: string | null;
  theme_pages: string | null;
  activity_date: string | null;  // 'YYYY-MM-DD'
  activity_ideas: string | null;
  looking_ahead_text: string | null;
  follow_up_text: string;
  post_meeting_notes: string | null;
  /** Claude's analysis of an uploaded photo of handwritten notes; optional,
   *  only defined after the 20261206 migration is applied. */
  post_meeting_notes_analysis?: CouncilNotesAnalysis | null;
  status: CouncilStatus;
  share_token: string;
  created_at: string;
  updated_at: string;
};

export type FsyLesson = {
  year: number;
  month: number;
  chapter_title: string | null;
  scripture: string | null;
  pages: string | null;
  idea_a: string | null;
  idea_b: string | null;
  fetched_at: string;
};

export type CouncilAgendaItem = {
  id: string;
  meeting_id: string;
  position: number;
  title: string;
  sub_note: string | null;
  created_at: string;
};

export type MeetingBlockRecurrenceKind = "weekly" | "monthly_nth";

export type MeetingBlock = {
  id: string;
  label: string;
  /** Set only for one-off blocks. */
  start_at: string | null;
  end_at: string | null;
  /** Null for one-off; otherwise 'weekly' or 'monthly_nth'. */
  recurrence_kind: MeetingBlockRecurrenceKind | null;
  recurrence_day_of_week: number | null;  // 0 = Sunday
  recurrence_nth: number | null;          // 1-5 for monthly_nth
  recurrence_time: string | null;         // 'HH:MM' local
  recurrence_duration_minutes: number | null;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  type: NotificationType | string;
  title: string;
  body: string | null;
  action_url: string | null;
  read_at: string | null;
  delivered_sms_at: string | null;
  created_at: string;
};

export type Speaker = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  is_active: boolean;
  last_spoke_date: string | null;
  /** Manual backfill of dates from before this app existed. */
  historical_dates?: string[];
  created_at: string;
  categories?: SpeakerCategory[]; // hydrated from speaker_categories join
  /** True if this speaker has any upcoming (non-declined) speaking assignment. */
  scheduled?: boolean;
};

export type SpeakerCategoryRow = {
  speaker_id: string;
  category: SpeakerCategory;
};

export type Topic = {
  id: string;
  title: string;
  description: string | null;
  last_used_date: string | null;
  is_active: boolean;
  created_at: string;
  categories?: SpeakerCategory[]; // hydrated from topic_categories join
};

export type HymnUsageTag =
  | "sacrament"
  | "funeral"
  | "baptism"
  | "stake_conference"
  | "christmas"
  | "easter"
  | "palm_sunday"
  | "fourth_of_july";

export const HYMN_USAGE_LABELS: Record<HymnUsageTag, string> = {
  sacrament: "Sacrament only",
  funeral: "Funeral",
  baptism: "Baptism",
  stake_conference: "Stake conference",
  christmas: "Christmas",
  easter: "Easter",
  palm_sunday: "Palm Sunday",
  fourth_of_july: "Fourth of July",
};

export type Hymn = {
  id: number;
  number: number;
  title: string;
  hymnal: "1985" | "new";
  usage_tags: string[];
  verse_note: string | null;
};

export type Program = {
  id: string;
  meeting_date: string;
  presiding: string | null;
  conducting_id: string | null;
  welcome_text: string | null;
  brief_reminders: string | null;
  /** Bishopric-only note shown in red on the dashboard card. Never
   *  printed and never visible on the conductor or public views. */
  planner_note: string | null;
  opening_hymn_id: number | null;
  sacrament_hymn_id: number | null;
  intermediate_hymn_id: number | null;
  intermediate_hymn_text: string | null;
  closing_hymn_id: number | null;
  /** Manual "Enter manually" text for slots that used to accept only a
   *  hymn-catalog pick. Optional — only defined after the manual-hymn-
   *  text migration is applied. Renderers prefer text if present, else
   *  fall back to the *_hymn_id lookup. */
  opening_hymn_text?: string | null;
  sacrament_hymn_text?: string | null;
  closing_hymn_text?: string | null;
  opening_hymn_verse_note: boolean;
  sacrament_hymn_verse_note: boolean;
  intermediate_hymn_verse_note: boolean;
  closing_hymn_verse_note: boolean;
  invocation: string | null;
  benediction: string | null;
  chorister: string | null;
  organist: string | null;
  releases: string | null;
  sustainings: string | null;
  move_in_welcomes: string | null;
  aaronic_sustainings: string | null;
  baptism_confirmation: string | null;
  baby_blessing: string | null;
  stake_business: string | null;
  ward_business_releases: boolean;
  ward_business_sustainings: boolean;
  ward_business_move_in_welcomes: boolean;
  ward_business_aaronic_sustainings: boolean;
  ward_business_baptism_confirmation: boolean;
  ward_business_baby_blessing: boolean;
  status: ProgramStatus;
  meeting_type: MeetingType;
  meeting_type_label: string | null;
  /** Ordered items that drive the Balance-of-Program section on
   *  special_occasion meetings. Null / empty on every other meeting type.
   *  Optional because the column arrives with the 20261129 migration. */
  special_program_items?: SpecialProgramItem[] | null;
  share_token: string;
  created_at: string;
  updated_at: string;
};

export type SpeakingAssignment = {
  id: string;
  program_id: string;
  speaker_id: string | null;
  custom_speaker_name: string | null;
  topic_id: string | null;
  custom_topic_text: string | null;
  slot: AssignmentSlot;
  length_minutes: number;
  status: AssignmentStatus;
  /** Bishop has reviewed the (possibly auto-generated) pick and finalized
   *  this slot. Until true the slot is a draft suggestion and the invite
   *  workflow is hidden. */
  slot_confirmed: boolean;
  asked_at: string | null;
  asked_by: string | null;
  confirmed_at: string | null;
  declined_at: string | null;
  /** Set the moment sendAssignmentInvite fires (native-SMS handoff). */
  invited_at: string | null;
  /** Set the moment buildReminderInvite fires. Used to render the
   *  "Reminded X ago" chip on the Planner and editor so leaders don't
   *  accidentally re-text the same speaker. */
  reminded_at: string | null;
  /** Optional — only defined after the decline-reason migration is applied.
   *  Captured either on the /c/[token] web page or via a follow-up SMS. */
  decline_reason?: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type SacramentEvent = {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  display_start: string;
  display_end: string;
  external_uid: string | null;
  as_brief_reminder: boolean;
  created_at: string;
};

export type AppSettings = {
  id: 1;
  default_welcome_text: string;
  assignment_paper_template: string;
  branch_name: string;
  calendar_ics_url: string | null;
  unit_type: "ward" | "branch";
  ward_business_footer: string;
  /** When true the bishop/branch president must click "Approve" on each
   *  auto-generated speaker + topic pick before the invite workflow opens.
   *  When false the approval step is skipped entirely and every slot is
   *  treated as pre-approved. Off by default. */
  require_speaker_approval: boolean;
  updated_at: string;
};
