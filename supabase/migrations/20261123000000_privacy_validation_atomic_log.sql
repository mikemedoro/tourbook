-- ============================================================
-- Privacy, validation, atomic show logging, and Supabase advisor fixes
--
-- Written against the live database as of 2026-11-23 (policies, functions,
-- indexes read via `supabase db query --linked`).
--
-- 1. Privacy: shows/follows of private profiles were readable by anyone.
-- 2. Validation: field limits were client-side only; enforce in the DB.
-- 3. log_show(): insert a show and its setlist in one transaction.
-- 4. Advisors (security): lock down SECURITY DEFINER trigger functions.
-- 5. Advisors (performance): (select auth.uid()) in every policy, split
--    FOR ALL policies that overlapped SELECT, add missing FK indexes.
--
-- Everything runs in one transaction when applied with `supabase db push`.
-- ============================================================

-- ------------------------------------------------------------
-- Profiles
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Profiles viewable when public or own" ON profiles;
CREATE POLICY "Profiles viewable when public or own"
  ON profiles FOR SELECT
  USING (is_public = true OR (select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- ------------------------------------------------------------
-- Shows (a public show is visible only if its owner's profile is public)
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Shows viewable when public or own" ON shows;
CREATE POLICY "Shows viewable when public or own"
  ON shows FOR SELECT
  USING (
    (select auth.uid()) = user_id
    OR (
      is_public = true
      AND EXISTS (
        SELECT 1 FROM profiles p
        WHERE p.id = shows.user_id AND p.is_public = true
      )
    )
  );

DROP POLICY IF EXISTS "Users can insert their own shows" ON shows;
CREATE POLICY "Users can insert their own shows"
  ON shows FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own shows" ON shows;
CREATE POLICY "Users can update their own shows"
  ON shows FOR UPDATE
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own shows" ON shows;
CREATE POLICY "Users can delete their own shows"
  ON shows FOR DELETE
  USING ((select auth.uid()) = user_id);

-- ------------------------------------------------------------
-- Setlist songs: visibility follows the (RLS-filtered) parent show.
-- The old FOR ALL "manage" policy also applied to SELECT, so two policies
-- ran on every read; split into INSERT / UPDATE / DELETE.
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Songs visible when show is visible" ON setlist_songs;
CREATE POLICY "Songs visible when show is visible"
  ON setlist_songs FOR SELECT
  USING (EXISTS (SELECT 1 FROM shows WHERE shows.id = setlist_songs.show_id));

DROP POLICY IF EXISTS "Users can manage songs for their shows" ON setlist_songs;
CREATE POLICY "Users can insert songs for their shows"
  ON setlist_songs FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can update songs for their shows"
  ON setlist_songs FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can delete songs for their shows"
  ON setlist_songs FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ));

-- ------------------------------------------------------------
-- Show photos: same pattern as setlist songs
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Photos visible when show is visible" ON show_photos;
CREATE POLICY "Photos visible when show is visible"
  ON show_photos FOR SELECT
  USING (EXISTS (SELECT 1 FROM shows WHERE shows.id = show_photos.show_id));

DROP POLICY IF EXISTS "Users can manage photos for their shows" ON show_photos;
CREATE POLICY "Users can insert photos for their shows"
  ON show_photos FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can update photos for their shows"
  ON show_photos FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can delete photos for their shows"
  ON show_photos FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ));

-- ------------------------------------------------------------
-- Follows: visible to the two participants, or when both profiles are
-- public. Follows are never updated, so only INSERT and DELETE.
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Follows are publicly viewable" ON follows;
CREATE POLICY "Follows viewable by participants or when both profiles public"
  ON follows FOR SELECT
  USING (
    (select auth.uid()) IN (follower_id, following_id)
    OR (
      EXISTS (SELECT 1 FROM profiles p WHERE p.id = follows.follower_id AND p.is_public = true)
      AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = follows.following_id AND p.is_public = true)
    )
  );

DROP POLICY IF EXISTS "Users can manage their own follows" ON follows;
CREATE POLICY "Users can follow as themselves"
  ON follows FOR INSERT
  WITH CHECK ((select auth.uid()) = follower_id);
CREATE POLICY "Users can delete their own follows"
  ON follows FOR DELETE
  USING ((select auth.uid()) = follower_id);

-- ------------------------------------------------------------
-- Notifications (rows are created only by the on_follow_created trigger)
-- ------------------------------------------------------------

DROP POLICY IF EXISTS "Users can view their own notifications" ON notifications;
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own notifications" ON notifications;
CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- ------------------------------------------------------------
-- Validation (mirrors the client Zod schemas). NOT VALID skips the scan of
-- existing rows; every existing row was checked on 2026-11-23 and passes,
-- so these can be VALIDATEd later. song_name allows '' because Setlist.fm
-- returns unnamed songs (two exist today).
-- ------------------------------------------------------------

ALTER TABLE profiles
  ADD CONSTRAINT profiles_username_format
    CHECK (username ~ '^[A-Za-z0-9_]{3,30}$') NOT VALID,
  ADD CONSTRAINT profiles_display_name_length
    CHECK (char_length(display_name) <= 50) NOT VALID,
  ADD CONSTRAINT profiles_bio_length
    CHECK (char_length(bio) <= 160) NOT VALID;

ALTER TABLE shows
  ADD CONSTRAINT shows_notes_length
    CHECK (char_length(notes) <= 2000) NOT VALID,
  ADD CONSTRAINT shows_other_acts_length
    CHECK (char_length(other_acts) <= 500) NOT VALID,
  ADD CONSTRAINT shows_artist_name_length
    CHECK (char_length(artist_name) BETWEEN 1 AND 500) NOT VALID,
  ADD CONSTRAINT shows_venue_name_length
    CHECK (char_length(venue_name) BETWEEN 1 AND 500) NOT VALID,
  ADD CONSTRAINT shows_venue_city_length
    CHECK (char_length(venue_city) BETWEEN 1 AND 200) NOT VALID,
  ADD CONSTRAINT shows_venue_state_length
    CHECK (char_length(venue_state) <= 200) NOT VALID,
  ADD CONSTRAINT shows_venue_country_length
    CHECK (char_length(venue_country) <= 200) NOT VALID;

ALTER TABLE setlist_songs
  ADD CONSTRAINT setlist_songs_name_length
    CHECK (char_length(song_name) <= 500) NOT VALID,
  ADD CONSTRAINT setlist_songs_position_positive
    CHECK (position > 0) NOT VALID;

-- ------------------------------------------------------------
-- Trigger functions. Based on the LIVE definitions (which differ from the
-- old schema.sql): display_name comes from the OAuth name only, never the
-- email. Changes: invalid chosen usernames fall back to a generated one,
-- generated usernames and display names are trimmed to fit the constraints.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  chosen_username    TEXT := NEW.raw_user_meta_data->>'username';
  generated_username TEXT;
BEGIN
  IF chosen_username ~ '^[A-Za-z0-9_]{3,30}$' THEN
    generated_username := chosen_username;
  ELSE
    -- Sanitized email local part (max 21 chars) + '_' + 8 hex = max 30
    generated_username := left(
      COALESCE(
        NULLIF(regexp_replace(split_part(COALESCE(NEW.email, ''), '@', 1), '[^a-zA-Z0-9_]', '', 'g'), ''),
        'user'
      ),
      21
    ) || '_' || substr(replace(NEW.id::text, '-', ''), 1, 8);
  END IF;

  INSERT INTO public.profiles (id, username, display_name, avatar_url)
  VALUES (
    NEW.id,
    generated_username,
    left(NULLIF(COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'), ''), 50),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO notifications (user_id, actor_id, type)
  VALUES (NEW.following_id, NEW.follower_id, 'follow');
  RETURN NEW;
END;
$$;

-- Trigger functions never need to be called through /rest/v1/rpc. Triggers
-- keep firing: EXECUTE is checked when a trigger is created, not when it fires.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_follow() FROM PUBLIC, anon, authenticated;

-- ------------------------------------------------------------
-- Atomic show + setlist insert
-- SECURITY INVOKER: RLS still applies; user_id is always the caller.
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.log_show(p_show jsonb, p_songs jsonb DEFAULT '[]'::jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  new_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;

  INSERT INTO shows (
    user_id, artist_name, artist_mbid, venue_name, venue_city, venue_state,
    venue_country, venue_lat, venue_lng, show_date, setlist_id,
    overall_rating, sound_rating, crowd_rating, setlist_rating, venue_rating,
    notes, other_acts
  )
  SELECT
    auth.uid(), s.artist_name, s.artist_mbid, s.venue_name, s.venue_city, s.venue_state,
    s.venue_country, s.venue_lat, s.venue_lng, s.show_date, s.setlist_id,
    s.overall_rating, s.sound_rating, s.crowd_rating, s.setlist_rating, s.venue_rating,
    s.notes, s.other_acts
  FROM jsonb_populate_record(NULL::shows, p_show) s
  RETURNING id INTO new_id;

  INSERT INTO setlist_songs (show_id, song_name, position, is_encore, is_highlighted)
  SELECT new_id, x.song_name, x.position, COALESCE(x.is_encore, false), COALESCE(x.is_highlighted, false)
  FROM jsonb_populate_recordset(NULL::setlist_songs, COALESCE(p_songs, '[]'::jsonb)) x;

  RETURN new_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.log_show(jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_show(jsonb, jsonb) TO authenticated;

-- ------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------

-- Unindexed foreign keys (advisor 0001); show_photos is also hit by RLS joins
CREATE INDEX IF NOT EXISTS show_photos_show_idx ON show_photos (show_id);
CREATE INDEX IF NOT EXISTS notifications_actor_idx ON notifications (actor_id);

-- Profile archive and feed both filter by user and sort by date. The
-- composite index serves user_id-only lookups too, so it replaces the old one.
CREATE INDEX IF NOT EXISTS shows_user_date_idx ON shows (user_id, show_date DESC);
DROP INDEX IF EXISTS shows_user_id_idx;
