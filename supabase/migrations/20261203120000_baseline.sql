-- ============================================================
-- Tourbook: the whole database schema
--
-- Squashed on 2026-12-03 from the live database, replacing schema.sql and the
-- migrations before it (they're in git history, with the reasoning behind
-- each change). A fresh Supabase project gets the full schema from this file;
-- the live project already has it and records it as applied.
--
-- Changes from here on go in new migration files after this one.
--
-- One known difference from live, and it's harmless: the length and format
-- CHECKs on profiles, shows and setlist_songs were added to live as NOT VALID
-- (rows older than them were never checked). Here they're ordinary checks,
-- as a fresh project has no older rows.
--
-- The storage policies call auth.uid() bare rather than as
-- (select auth.uid()), because that's how they are on live.
--
-- Tables need no GRANTs: Supabase's default privileges give anon,
-- authenticated and service_role access, and row-level security decides
-- what each user actually sees. Functions are different, see below.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;

-- ------------------------------------------------------------
-- Short ids for readable show URLs
--
-- /show/brand-new-philadelphia-2026-10-16-k3x9q2: the six characters at the
-- end are the key; the words in front are rebuilt by the app. 31 characters
-- (lowercase letters and digits without 0, 1, i, l, o, which read alike),
-- so 31^6, about 887 million ids.
--
-- SECURITY DEFINER so the uniqueness check sees every show, including other
-- people's private ones that RLS would hide from the inserting user. It
-- takes no input and returns a random string. Defined before shows, whose
-- short_id column defaults to it.
-- ------------------------------------------------------------

CREATE FUNCTION public.generate_show_short_id()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  alphabet constant text := '23456789abcdefghjkmnpqrstuvwxyz';
  candidate text;
BEGIN
  LOOP
    candidate := '';
    FOR i IN 1..6 LOOP
      candidate := candidate || substr(alphabet, 1 + floor(random() * 31)::int, 1);
    END LOOP;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.shows WHERE short_id = candidate);
  END LOOP;
  RETURN candidate;
END;
$$;

-- ============================================================
-- Tables
-- ============================================================

-- One per user, made by handle_new_user on signup
CREATE TABLE public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  username     text NOT NULL UNIQUE,
  display_name text,
  avatar_url   text,
  bio          text,
  is_public    boolean NOT NULL DEFAULT true,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_format CHECK (username ~ '^[A-Za-z0-9_]{3,30}$'),
  CONSTRAINT profiles_display_name_length CHECK (char_length(display_name) <= 50),
  CONSTRAINT profiles_bio_length CHECK (char_length(bio) <= 160)
);

-- Logged concerts
CREATE TABLE public.shows (
  id                  uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  artist_name         text NOT NULL,
  artist_mbid         text,  -- MusicBrainz id, from setlist.fm
  artist_setlistfm_id text,
  venue_name          text NOT NULL,
  venue_city          text NOT NULL,
  venue_state         text,
  venue_country       text NOT NULL,
  venue_lat           double precision,
  venue_lng           double precision,
  show_date           date NOT NULL,
  setlist_id          text,  -- setlist.fm setlist id
  overall_rating      smallint CHECK (overall_rating BETWEEN 1 AND 5),
  sound_rating        smallint CHECK (sound_rating BETWEEN 1 AND 5),
  crowd_rating        smallint CHECK (crowd_rating BETWEEN 1 AND 5),
  setlist_rating      smallint CHECK (setlist_rating BETWEEN 1 AND 5),
  venue_rating        smallint CHECK (venue_rating BETWEEN 1 AND 5),
  notes               text,
  is_public           boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  other_acts          text,  -- the rest of the bill, free text
  short_id            text NOT NULL DEFAULT public.generate_show_short_id(),
  CONSTRAINT shows_artist_name_length CHECK (char_length(artist_name) BETWEEN 1 AND 500),
  CONSTRAINT shows_venue_name_length CHECK (char_length(venue_name) BETWEEN 1 AND 500),
  CONSTRAINT shows_venue_city_length CHECK (char_length(venue_city) BETWEEN 1 AND 200),
  CONSTRAINT shows_venue_state_length CHECK (char_length(venue_state) <= 200),
  CONSTRAINT shows_venue_country_length CHECK (char_length(venue_country) <= 200),
  CONSTRAINT shows_notes_length CHECK (char_length(notes) <= 2000),
  CONSTRAINT shows_other_acts_length CHECK (char_length(other_acts) <= 500),
  CONSTRAINT shows_short_id_format CHECK (short_id ~ '^[23456789abcdefghjkmnpqrstuvwxyz]{6}$')
);

-- A show's setlist (song_name may be '': setlist.fm has unnamed songs)
CREATE TABLE public.setlist_songs (
  id             uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  show_id        uuid NOT NULL REFERENCES public.shows (id) ON DELETE CASCADE,
  song_name      text NOT NULL,
  position       smallint NOT NULL,
  is_encore      boolean NOT NULL DEFAULT false,
  is_highlighted boolean NOT NULL DEFAULT false,
  CONSTRAINT setlist_songs_name_length CHECK (char_length(song_name) <= 500),
  CONSTRAINT setlist_songs_position_positive CHECK (position > 0)
);

-- Photos on a show; the files are in the show-photos storage bucket
CREATE TABLE public.show_photos (
  id           uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  show_id      uuid NOT NULL REFERENCES public.shows (id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.follows (
  follower_id  uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id <> following_id)
);

-- In-app notifications, made by the on_follow_created trigger
CREATE TABLE public.notifications (
  id         uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,  -- recipient
  actor_id   uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,  -- who did it
  type       text NOT NULL CHECK (type = 'follow'),
  read       boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Genre cache, from setlist.fm and MusicBrainz tags
CREATE TABLE public.artist_genres (
  artist_mbid text PRIMARY KEY,
  artist_name text NOT NULL,
  genres      text[] NOT NULL DEFAULT '{}',
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- Indexes
-- ============================================================

-- Profile archive and feed: by user, newest first (serves user_id lookups too)
CREATE INDEX shows_user_date_idx ON public.shows (user_id, show_date DESC);
CREATE INDEX shows_show_date_idx ON public.shows (show_date DESC);
CREATE INDEX shows_created_at_idx ON public.shows (created_at DESC);
CREATE INDEX shows_artist_mbid_idx ON public.shows (artist_mbid);
CREATE INDEX shows_setlist_id_idx ON public.shows (setlist_id) WHERE setlist_id IS NOT NULL;
CREATE UNIQUE INDEX shows_short_id_key ON public.shows (short_id);
-- A setlist.fm setlist is one performance: each user logs it once. Two sets
-- on one night have different setlist ids and log separately.
CREATE UNIQUE INDEX shows_user_setlist_key ON public.shows (user_id, setlist_id)
  WHERE setlist_id IS NOT NULL;

CREATE INDEX setlist_songs_show_idx ON public.setlist_songs (show_id);
CREATE INDEX show_photos_show_idx ON public.show_photos (show_id);
CREATE INDEX follows_follower_idx ON public.follows (follower_id);
CREATE INDEX follows_following_idx ON public.follows (following_id);
CREATE INDEX notifications_user_id_idx ON public.notifications (user_id, created_at DESC);
CREATE INDEX notifications_unread_idx ON public.notifications (user_id, read) WHERE read = false;
CREATE INDEX notifications_actor_idx ON public.notifications (actor_id);

-- ============================================================
-- Trigger functions
-- ============================================================

-- A profile for each new user. The username is the one chosen at signup if
-- it's valid, otherwise made from the email; display_name comes from the
-- OAuth name only, never from the email address.
CREATE FUNCTION public.handle_new_user()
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

-- Tell the followed user
CREATE FUNCTION public.handle_new_follow()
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
  AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_follow();

-- ============================================================
-- log_show: a show and its setlist in one transaction
-- SECURITY INVOKER, so RLS applies; user_id is always the caller.
-- ============================================================

CREATE FUNCTION public.log_show(p_show jsonb, p_songs jsonb DEFAULT '[]'::jsonb)
RETURNS uuid
LANGUAGE plpgsql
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

-- ============================================================
-- Who can call the functions
--
-- Supabase lets anon and authenticated call new functions through
-- /rest/v1/rpc by default. Triggers never need calling (they fire without
-- EXECUTE), and the rest are for signed-in users only.
-- ============================================================

REVOKE EXECUTE ON FUNCTION public.generate_show_short_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_show_short_id() TO authenticated;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_follow() FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.log_show(jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_show(jsonb, jsonb) TO authenticated;

-- ============================================================
-- Row-level security
--
-- Write auth.uid() as (select auth.uid()) so it's worked out once per
-- query, not once per row. Avoid FOR ALL policies: they apply to SELECT too
-- and stack with the read policy.
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.setlist_songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artist_genres ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Profiles viewable when public or own" ON public.profiles
  FOR SELECT USING (is_public = true OR (select auth.uid()) = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles
  FOR INSERT WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);

-- Shows: a public show is visible only while its owner's profile is public
CREATE POLICY "Shows viewable when public or own" ON public.shows
  FOR SELECT USING (
    (select auth.uid()) = user_id
    OR (
      is_public = true
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = shows.user_id AND p.is_public = true)
    )
  );
CREATE POLICY "Users can insert their own shows" ON public.shows
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can update their own shows" ON public.shows
  FOR UPDATE USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users can delete their own shows" ON public.shows
  FOR DELETE USING ((select auth.uid()) = user_id);

-- Setlist songs: visible when the show is (the subquery is itself filtered by RLS)
CREATE POLICY "Songs visible when show is visible" ON public.setlist_songs
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.shows WHERE shows.id = setlist_songs.show_id));
CREATE POLICY "Users can insert songs for their shows" ON public.setlist_songs
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can update songs for their shows" ON public.setlist_songs
  FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can delete songs for their shows" ON public.setlist_songs
  FOR DELETE USING (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = setlist_songs.show_id AND shows.user_id = (select auth.uid())
  ));

-- Show photos: the same pattern
CREATE POLICY "Photos visible when show is visible" ON public.show_photos
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.shows WHERE shows.id = show_photos.show_id));
CREATE POLICY "Users can insert photos for their shows" ON public.show_photos
  FOR INSERT WITH CHECK (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can update photos for their shows" ON public.show_photos
  FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ));
CREATE POLICY "Users can delete photos for their shows" ON public.show_photos
  FOR DELETE USING (EXISTS (
    SELECT 1 FROM public.shows
    WHERE shows.id = show_photos.show_id AND shows.user_id = (select auth.uid())
  ));

-- Follows: visible to the two people involved, or when both profiles are public
CREATE POLICY "Follows viewable by participants or when both profiles public" ON public.follows
  FOR SELECT USING (
    (select auth.uid()) = follower_id
    OR (select auth.uid()) = following_id
    OR (
      EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = follows.follower_id AND p.is_public = true)
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = follows.following_id AND p.is_public = true)
    )
  );
CREATE POLICY "Users can follow as themselves" ON public.follows
  FOR INSERT WITH CHECK ((select auth.uid()) = follower_id);
CREATE POLICY "Users can delete their own follows" ON public.follows
  FOR DELETE USING ((select auth.uid()) = follower_id);

-- Notifications: only ever inserted by the SECURITY DEFINER trigger
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING ((select auth.uid()) = user_id);
CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);

-- Artist genres: read-only
CREATE POLICY "Artist genres readable by all" ON public.artist_genres
  FOR SELECT USING (true);

-- ============================================================
-- Storage: show photos (public bucket, 5 MB, images only)
-- Files live at <user_id>/<show_id>/<uuid>.<ext>
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('show-photos', 'show-photos', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users can upload their own show photos" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'show-photos' AND auth.uid()::text = (storage.foldername(name))[1]
  );
CREATE POLICY "Users can delete their own show photos" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'show-photos' AND auth.uid()::text = (storage.foldername(name))[1]
  );
