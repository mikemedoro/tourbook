-- ============================================================
-- Short ids for readable show URLs
--
-- /show/brand-new-philadelphia-2026-10-16-k3x9q2
--
-- The six characters at the end are the real key; the words in front are
-- decoration the app rebuilds and redirects to. Old /show/<uuid> links keep
-- working: the page looks the uuid up and redirects.
--
-- Additive only: a new column, a generator, a format check and a unique index.
-- Existing rows are backfilled here; new rows get an id from the column default,
-- so log_show and every other insert need no change. Runs in one transaction.
-- ============================================================

-- 31 characters: lowercase letters and digits without 0, 1, i, l, o, which
-- read alike. 31^6 is about 887 million ids.
--
-- SECURITY DEFINER so the uniqueness check sees every show, including other
-- people's private ones that RLS would hide from the inserting user. It reads
-- one column and returns a random string; it takes no input.
CREATE OR REPLACE FUNCTION public.generate_show_short_id()
RETURNS text
LANGUAGE plpgsql
VOLATILE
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

ALTER TABLE public.shows ADD COLUMN IF NOT EXISTS short_id text;

-- The function refers to the column, so it is created first and only called once
-- the column exists. Rows are filled one at a time so each sees the ones before.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN SELECT id FROM public.shows WHERE short_id IS NULL LOOP
    UPDATE public.shows SET short_id = public.generate_show_short_id() WHERE id = r.id;
  END LOOP;
END;
$$;

ALTER TABLE public.shows
  ALTER COLUMN short_id SET DEFAULT public.generate_show_short_id(),
  ALTER COLUMN short_id SET NOT NULL,
  ADD CONSTRAINT shows_short_id_format CHECK (short_id ~ '^[23456789abcdefghjkmnpqrstuvwxyz]{6}$');

CREATE UNIQUE INDEX IF NOT EXISTS shows_short_id_key ON public.shows (short_id);

-- Only inserts call it, through the column default
REVOKE EXECUTE ON FUNCTION public.generate_show_short_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.generate_show_short_id() TO authenticated;
