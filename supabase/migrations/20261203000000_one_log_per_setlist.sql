-- ============================================================
-- One log per setlist
--
-- A setlist.fm setlist is one performance, so a user logging the same one
-- twice is always a slip. Two sets on one night have different setlist ids
-- and still log separately; shows typed in without a setlist aren't covered
-- (the log form warns about those instead).
--
-- log_show needs no change: a second log of a setlist now fails with
-- unique_violation (23505), which the form explains.
--
-- If anyone already has a setlist logged twice, this stops before building
-- the index and names the rows, so they can be merged or deleted first.
-- ============================================================

DO $$
DECLARE
  dupes text;
BEGIN
  SELECT string_agg(
           format('user %s, setlist %s: shows %s', user_id, setlist_id, ids),
           E'\n'
         )
  INTO dupes
  FROM (
    SELECT user_id, setlist_id, string_agg(short_id, ', ' ORDER BY created_at) AS ids
    FROM public.shows
    WHERE setlist_id IS NOT NULL
    GROUP BY user_id, setlist_id
    HAVING count(*) > 1
  ) d;

  IF dupes IS NOT NULL THEN
    RAISE EXCEPTION E'Some setlists are logged more than once by the same user:\n%', dupes
      USING HINT = 'Delete or merge the extra shows, then run this migration again.';
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS shows_user_setlist_key
  ON public.shows (user_id, setlist_id)
  WHERE setlist_id IS NOT NULL;
