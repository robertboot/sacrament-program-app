-- AI-analyzed post-meeting notes for Council meetings.
--
-- Shape (jsonb):
--   {
--     "transcription": "verbatim text Claude read off the photo",
--     "action_items":   ["Follow up with Bro. Smith about ...", ...],
--     "decisions":      ["Moved Christmas party to Dec 16", ...],
--     "processed_at":   "2026-12-06T15:34:12.123Z",
--     "model":          "claude-opus-5-5"
--   }
--
-- One row keeps one analysis; re-uploading replaces it. Future meetings
-- pull action_items into their "Pull items from last meeting" offer.
alter table council_meetings
  add column if not exists post_meeting_notes_analysis jsonb;
