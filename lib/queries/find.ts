import { cache } from "react"

import { cleanArtistName } from "@/lib/artist-tally"
import { createClient } from "@/lib/supabase/server"
import { sameVenueName } from "@/lib/venue-match"
import type { Profile, Show } from "@/types/database"

/**
 * People to suggest on Find before anyone types.
 *
 *   sharedNights  people who logged a night the viewer also logged: same date,
 *                 and the same Setlist.fm setlist or the same venue, matched the
 *                 way the feed's "was there too" matches
 *   recent        people who logged something lately, so a small community
 *                 still has someone to show
 *
 * Both leave out the viewer and anyone they already follow, and only ever see
 * public shows on public profiles (RLS decides; private rows never arrive).
 */

type SuggestedProfile = Pick<Profile, "id" | "username" | "display_name" | "bio">

export type Suggestion = SuggestedProfile & {
  /** Nights in common, for sharedNights; 0 for recent. */
  shared: number
  /** The most recent show that put them on the list. */
  artist: string
  showDate: string
}

const SHARED_LIMIT = 8
const RECENT_LIMIT = 5
/** The viewer's most recent nights to match against: plenty for a suggestion list. */
const NIGHTS_CHECKED = 200
const CANDIDATE_ROWS = 1000
const RECENT_ROWS = 100

type CandidateRow = Pick<
  Show,
  "user_id" | "show_date" | "venue_name" | "setlist_id" | "artist_name" | "created_at"
> & {
  profiles: SuggestedProfile | null
}

const CANDIDATE_COLUMNS =
  "user_id, show_date, venue_name, setlist_id, artist_name, created_at, profiles(id, username, display_name, bio)"

export const getSuggestedPeople = cache(async (viewerId: string) => {
  const supabase = await createClient()

  const [{ data: mine }, { data: follows }] = await Promise.all([
    supabase
      .from("shows")
      .select("show_date, venue_name, setlist_id")
      .eq("user_id", viewerId)
      .order("show_date", { ascending: false })
      .limit(NIGHTS_CHECKED),
    supabase.from("follows").select("following_id").eq("follower_id", viewerId),
  ])
  const skip = new Set([viewerId, ...(follows ?? []).map((f) => f.following_id)])
  const nights = mine ?? []

  // Shared nights
  const byPerson = new Map<string, Suggestion>()
  if (nights.length > 0) {
    const { data } = await supabase
      .from("shows")
      .select(CANDIDATE_COLUMNS)
      .in("show_date", [...new Set(nights.map((n) => n.show_date))])
      .neq("user_id", viewerId)
      .order("show_date", { ascending: false })
      .limit(CANDIDATE_ROWS)

    // A person counts once per night, however many acts they logged from it
    const counted = new Set<string>()
    for (const row of (data as CandidateRow[] | null) ?? []) {
      const person = row.profiles
      if (!person || skip.has(row.user_id)) continue
      const night = nights.find(
        (n) =>
          n.show_date === row.show_date &&
          ((!!n.setlist_id && n.setlist_id === row.setlist_id) ||
            sameVenueName(n.venue_name, row.venue_name)),
      )
      if (!night) continue
      const key = `${row.user_id}|${row.show_date}|${night.venue_name}`
      if (counted.has(key)) continue
      counted.add(key)

      const existing = byPerson.get(row.user_id)
      if (existing) existing.shared += 1
      else
        byPerson.set(row.user_id, {
          ...person,
          shared: 1,
          artist: cleanArtistName(row.artist_name),
          showDate: row.show_date,
        })
    }
  }
  const sharedNights = [...byPerson.values()]
    .sort((a, b) => b.shared - a.shared || b.showDate.localeCompare(a.showDate))
    .slice(0, SHARED_LIMIT)

  // Recently active: newest logs first, one entry per person
  const { data: recentRows } = await supabase
    .from("shows")
    .select(CANDIDATE_COLUMNS)
    .eq("is_public", true)
    .neq("user_id", viewerId)
    .order("created_at", { ascending: false })
    .limit(RECENT_ROWS)

  const seen = new Set([...skip, ...sharedNights.map((p) => p.id)])
  const recent: Suggestion[] = []
  for (const row of (recentRows as CandidateRow[] | null) ?? []) {
    if (recent.length >= RECENT_LIMIT) break
    if (!row.profiles || seen.has(row.user_id)) continue
    seen.add(row.user_id)
    recent.push({
      ...row.profiles,
      shared: 0,
      artist: cleanArtistName(row.artist_name),
      showDate: row.show_date,
    })
  }

  return { sharedNights, recent }
})
