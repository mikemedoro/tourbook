-- ============================================================
-- Tourbook — Supabase Database Schema
--
-- Full schema for a fresh project: run once in the Supabase SQL editor.
-- Mirrors production as of 2026-11-23, after
-- migrations/20261123000000_privacy_validation_atomic_log.sql.
-- Existing databases: apply changes as files in supabase/migrations/ and
-- keep this file in sync.
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- Tables
-- ============================================================

-- User profiles (extends auth.users)
CREATE TABLE profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username      TEXT UNIQUE NOT NULL,
  display_name  TEXT,
  avatar_url    TEXT,
  bio           TEXT,
  is_public     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT profiles_username_format     CHECK (username ~ '^[A-Za-z0-9_]{3,30}$'),
  CONSTRAINT profiles_display_name_length CHECK (char_length(display_name) <= 50),
  CONSTRAINT profiles_bio_length          CHECK (char_length(bio) <= 160)
);

-- Logged concerts
CREATE TABLE shows (
  id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id               UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  artist_name           TEXT NOT NULL,
  artist_mbid           TEXT,                  -- MusicBrainz ID (from Setlist.fm)
  artist_setlistfm_id   TEXT,
  venue_name            TEXT NOT NULL,
  venue_city            TEXT NOT NULL,
  venue_state           TEXT,
  venue_country         TEXT NOT NULL,
  venue_lat             DOUBLE PRECISION,
  venue_lng             DOUBLE PRECISION,
  show_date             DATE NOT NULL,
  setlist_id            TEXT,                  -- Setlist.fm setlist ID
  overall_rating        SMALLINT CHECK (overall_rating BETWEEN 1 AND 5),
  sound_rating          SMALLINT CHECK (sound_rating BETWEEN 1 AND 5),
  crowd_rating          SMALLINT CHECK (crowd_rating BETWEEN 1 AND 5),
  setlist_rating        SMALLINT CHECK (setlist_rating BETWEEN 1 AND 5),
  venue_rating          SMALLINT CHECK (venue_rating BETWEEN 1 AND 5),
  other_acts            TEXT,                  -- Other acts on the bill (free text, optionally auto-filled)
  notes                 TEXT,
  is_public             BOOLEAN NOT NULL DEFAULT true,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT shows_notes_length         CHECK (char_length(notes) <= 2000),
  CONSTRAINT shows_other_acts_length    CHECK (char_length(other_acts) <= 500),
  CONSTRAINT shows_artist_name_length   CHECK (char_length(artist_name) BETWEEN 1 AND 500),
  CONSTRAINT shows_venue_name_length    CHECK (char_length(venue_name) BETWEEN 1 AND 500),
  CONSTRAINT shows_venue_city_length    CHECK (char_length(venue_city) BETWEEN 1 AND 200),
  CONSTRAINT shows_venue_state_length   CHECK (char_length(venue_state) <= 200),
  CONSTRAINT shows_venue_country_length CHECK (char_length(venue_country) <= 200)
);

-- Songs from a show's setlist (song_name may be '': Setlist.fm has unnamed songs)
CREATE TABLE setlist_songs (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  show_id         UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  song_name       TEXT NOT NULL,
  position        SMALLINT NOT NULL,
  is_encore       BOOLEAN NOT NULL DEFAULT false,
  is_highlighted  BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT setlist_songs_name_length       CHECK (char_length(song_name) <= 500),
  CONSTRAINT setlist_songs_position_positive CHECK (position > 0)
);

-- Photos attached to a show (stored in Supabase Storage)
CREATE TABLE show_photos (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  show_id       UUID NOT NULL REFERENCES shows(id) ON DELETE CASCADE,
  storage_path  TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Social follows
CREATE TABLE follows (
  follower_id   UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  following_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

-- In-app notifications (created by the on_follow_created trigger)
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,  -- recipient
  actor_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,  -- who did it
  type        TEXT NOT NULL CHECK (type = 'follow'),
  read        BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Artist genre cache (populated from Setlist.fm/MusicBrainz tags)
CREATE TABLE artist_genres (
  artist_mbid   TEXT PRIMARY KEY,
  artist_name   TEXT NOT NULL,
  genres        TEXT[] NOT NULL DEFAULT '{}',
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Indexes
-- ============================================================

CREATE INDEX shows_user_date_idx       ON shows(user_id, show_date DESC);
CREATE INDEX shows_show_date_idx       ON shows(show_date DESC);
CREATE INDEX shows_artist_mbid_idx     ON shows(artist_mbid);
CREATE INDEX shows_setlist_id_idx      ON shows(setlist_id) WHERE setlist_id IS NOT NULL;
-- One log per setlist.fm setlist for each user
CREATE UNIQUE INDEX shows_user_setlist_key ON shows(user_id, setlist_id) WHERE setlist_id IS NOT NULL;
CREATE INDEX shows_created_at_idx      ON shows(created_at DESC);
CREATE INDEX setlist_songs_show_idx    ON setlist_songs(show_id);
CREATE INDEX show_photos_show_idx      ON show_photos(show_id);
CREATE INDEX follows_follower_idx      ON follows(follower_id);
CREATE INDEX follows_following_idx     ON follows(following_id);
CREATE INDEX notifications_user_id_idx ON notifications(user_id, created_at DESC);
CREATE INDEX notifications_unread_idx  ON notifications(user_id, read) WHERE read = false;
CREATE INDEX notifications_actor_idx   ON notifications(actor_id);

-- ============================================================
-- Trigger functions
-- ============================================================

-- Auto-create a profile on signup. display_name comes from the OAuth name
-- only, never from the email address.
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

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Notify the followed user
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

CREATE TRIGGER on_follow_created
  AFTER INSERT ON follows
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_follow();

-- Not callable through /rest/v1/rpc (triggers still fire)
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_follow() FROM PUBLIC, anon, authenticated;

-- ============================================================
-- RPC: atomic show + setlist insert (RLS applies; user_id is always the caller)
-- ============================================================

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

-- ============================================================
-- Row Level Security (RLS)
-- Always write auth.uid() as (select auth.uid()) so it is evaluated once
-- per query, not per row. Avoid FOR ALL policies: they also apply to
-- SELECT and stack with the read policy.
-- ============================================================

ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE shows         ENABLE ROW LEVEL SECURITY;
ALTER TABLE setlist_songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE show_photos   ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows       ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE artist_genres ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Profiles viewable when public or own"
  ON profiles FOR SELECT
  USING (is_public = true OR (select auth.uid()) = id);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- Shows: a public show is visible only when its owner's profile is public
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

CREATE POLICY "Users can insert their own shows"
  ON shows FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update their own shows"
  ON shows FOR UPDATE
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete their own shows"
  ON shows FOR DELETE
  USING ((select auth.uid()) = user_id);

-- Setlist songs: visible when the parent show is (the subquery is RLS-filtered)
CREATE POLICY "Songs visible when show is visible"
  ON setlist_songs FOR SELECT
  USING (EXISTS (SELECT 1 FROM shows WHERE shows.id = setlist_songs.show_id));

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

-- Show photos: same pattern
CREATE POLICY "Photos visible when show is visible"
  ON show_photos FOR SELECT
  USING (EXISTS (SELECT 1 FROM shows WHERE shows.id = show_photos.show_id));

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

-- Follows: visible to participants, or when both profiles are public
CREATE POLICY "Follows viewable by participants or when both profiles public"
  ON follows FOR SELECT
  USING (
    (select auth.uid()) IN (follower_id, following_id)
    OR (
      EXISTS (SELECT 1 FROM profiles p WHERE p.id = follows.follower_id AND p.is_public = true)
      AND EXISTS (SELECT 1 FROM profiles p WHERE p.id = follows.following_id AND p.is_public = true)
    )
  );

CREATE POLICY "Users can follow as themselves"
  ON follows FOR INSERT
  WITH CHECK ((select auth.uid()) = follower_id);

CREATE POLICY "Users can delete their own follows"
  ON follows FOR DELETE
  USING ((select auth.uid()) = follower_id);

-- Notifications (inserted only by the SECURITY DEFINER trigger)
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Artist genres (read-only)
CREATE POLICY "Artist genres readable by all"
  ON artist_genres FOR SELECT
  USING (true);

-- ============================================================
-- Storage: show photos (public bucket, 5 MB, images only)
-- Objects live at <user_id>/<show_id>/<uuid>.<ext>
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('show-photos', 'show-photos', true, 5242880,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload their own show photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'show-photos' AND (select auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own show photos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'show-photos' AND (select auth.uid())::text = (storage.foldername(name))[1]);
