import { cache } from "react"

import { parseShowKey } from "@/lib/show-url"
import { createClient } from "@/lib/supabase/server"
import { sameVenueName, venueNamePattern } from "@/lib/venue-match"
import type { Profile, ShowWithSongs } from "@/types/database"

/**
 * Queries for the single-show page.
 *
 * Visibility is left entirely to RLS: a show comes back only if it is the
 * viewer's own, or it is public and its owner's profile is public. A missing row
 * therefore means "doesn't exist or isn't yours to see", and the page answers
 * both the same way, the same as private profiles.
 */

/** Looks a show up by the /show/[id] segment: a readable URL or a legacy uuid. */
export const getShow = cache(async (segment: string) => {
  const key = parseShowKey(segment)
  if (!key) return null
  const supabase = await createClient()
  const { data } = await supabase
    .from("shows")
    .select("*, setlist_songs(*), show_photos(*), profiles(username, display_name)")
    .eq(key.column, key.value)
    .order("position", { referencedTable: "setlist_songs", ascending: true })
    .order("created_at", { referencedTable: "show_photos", ascending: true })
    .maybeSingle()
  return data as ShowWithSongs | null
})

/**
 * Where this show falls in its owner's history, and how many they've logged:
 * show 19 of 42.
 *
 * Counted over the shows this viewer can see, so for a visitor it skips the
 * owner's private entries, matching the totals on the profile page. Shows on the
 * same date are ordered by when they were logged, so the number is stable.
 */
export const getShowNumber = cache(async (userId: string, showDate: string, createdAt: string) => {
  const supabase = await createClient()
  const [total, before, sameDayBefore] = await Promise.all([
    supabase.from("shows").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabase
      .from("shows")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .lt("show_date", showDate),
    supabase
      .from("shows")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("show_date", showDate)
      .lt("created_at", createdAt),
  ])
  if (total.error || before.error || sameDayBefore.error) return null
  const n = (before.count ?? 0) + (sameDayBefore.count ?? 0) + 1
  return { n, total: Math.max(total.count ?? 0, n) }
})

export type AlsoThere = {
  id: string
  short_id: string
  artist_name: string
  venue_city: string
  venue_name: string
  show_date: string
  overall_rating: number | null
  user_id: string
  profiles: Pick<Profile, "username" | "display_name"> | null
}

/**
 * Other people who logged the same night.
 *
 * Two ways to be in the same room: the same Setlist.fm setlist, or the same
 * venue on the same date. The second also catches someone who logged the opener
 * rather than the headliner, and manual entries with no setlist. Venue names are
 * matched the same way the feed matches them (see venue-match).
 */
export const getAlsoThere = cache(
  async (userId: string, showDate: string, venueName: string, setlistId: string | null) => {
    const supabase = await createClient()
    const columns =
      "id, short_id, artist_name, venue_city, venue_name, show_date, overall_rating, user_id, profiles(username, display_name)"

    const [byVenue, bySetlist] = await Promise.all([
      supabase
        .from("shows")
        .select(columns)
        .eq("show_date", showDate)
        .ilike("venue_name", venueNamePattern(venueName))
        .neq("user_id", userId)
        .limit(100),
      setlistId
        ? supabase
            .from("shows")
            .select(columns)
            .eq("setlist_id", setlistId)
            .neq("user_id", userId)
            .limit(50)
        : Promise.resolve({ data: [] }),
    ])

    // One row per person: someone who logged both the opener and the headliner
    // was still only there once.
    const byUser = new Map<string, AlsoThere>()
    for (const row of [
      ...((bySetlist.data as AlsoThere[] | null) ?? []),
      ...((byVenue.data as AlsoThere[] | null) ?? []).filter((r) =>
        sameVenueName(r.venue_name, venueName),
      ),
    ]) {
      if (!row.profiles || byUser.has(row.user_id)) continue
      byUser.set(row.user_id, row)
    }
    return [...byUser.values()]
  },
)
