-- New meeting type: special_occasion.
--
-- Designed for meetings whose program doesn't fit the fixed
-- first/second/concluding speaker + intermediate hymn shape — primary
-- programs, Christmas/Easter programs, visiting-authority meetings,
-- musical specials, etc. Every other section of the regular program
-- still applies (opening hymn, sacrament, closing hymn, invocation,
-- benediction, business sections, etc.); only the "Balance of Program"
-- block is driven by a free-form ordered list the leader builds.
--
-- Note: `alter type ... add value` must NOT run inside a larger
-- transaction with statements that reference the new value. The
-- Supabase SQL editor runs each statement in its own transaction by
-- default, so pasting this file wholesale works.

alter type meeting_type add value if not exists 'special_occasion';

-- Ordered program items for a special-occasion meeting. Each item is
-- { id, kind, title, subtitle }:
--   kind = 'speaker'          — title: speaker name, subtitle: topic
--   kind = 'musical_number'   — title: song, subtitle: performers
--   kind = 'note'             — title: headline, subtitle: detail
-- Shape stays loose so we can add more kinds later without another
-- migration.
alter table programs
  add column if not exists special_program_items jsonb;
