-- ============================================================
-- Indexes for the show page and the logged-order feed
--
-- 1. "Also there" on /show/[id] finds other people's shows with the same
--    Setlist.fm setlist. (The same-venue-and-date half of that lookup is
--    already served by shows_show_date_idx.)
-- 2. The feed and Discover now sort by when a show was logged.
--
-- Additive only. Safe to apply with `supabase db push`.
-- ============================================================

CREATE INDEX IF NOT EXISTS shows_setlist_id_idx
  ON shows (setlist_id)
  WHERE setlist_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS shows_created_at_idx
  ON shows (created_at DESC);
