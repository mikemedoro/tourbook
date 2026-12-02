import { showHref } from "@/lib/show-url"
import { createClient } from "@/lib/supabase/server"
import { sameVenueName } from "@/lib/venue-match"
import type { ShowWithSongs } from "@/types/database"

export const FEED_PAGE_SIZE = 20

/** Someone from the viewer's circle who logged the same night. */
export type Companion = {
  userId: string
  /** Their own entry for the night */
  href: string
  username: string
  displayName: string | null
}

export type FeedPage = {
  shows: ShowWithSongs[]
  hasMore: boolean
  /** Keyed by feed show id. Only people the viewer follows, plus the viewer. */
  companions: Record<string, Companion[]>
}

const EMPTY: FeedPage = { shows: [], hasMore: false, companions: {} }

/**
 * One page of the social feed.
 *
 *   following  you and the people you follow (signed in only)
 *   everyone   every public show (Discover), readable signed out
 *
 * Both run by the date of the show, newest first, so backfilling old shows files
 * them where they happened instead of on top. Shows on the same date fall back
 * to newest logged, then id, so the order is stable for paging.
 */
export async function getFeedPage(
  scope: "following" | "everyone",
  offset: number,
): Promise<FeedPage> {
  // Reached from a server action, so the offset is client input
  offset = Number.isSafeInteger(offset) && offset > 0 ? offset : 0

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (scope === "following" && !user) return EMPTY

  let followingIds: string[] = []
  if (user) {
    const { data: follows } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user.id)
    followingIds = (follows ?? []).map((f) => f.following_id)
  }

  let query = supabase
    .from("shows")
    .select("*, setlist_songs(*), show_photos(*), profiles(username, display_name)")
    .eq("is_public", true)
    .order("show_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + FEED_PAGE_SIZE) // one extra row to detect hasMore

  if (scope === "following") query = query.in("user_id", [user!.id, ...followingIds])

  const { data } = await query
  const all = (data as ShowWithSongs[] | null) ?? []
  const shows = all.slice(0, FEED_PAGE_SIZE)

  return {
    shows,
    hasMore: all.length > FEED_PAGE_SIZE,
    companions: user ? await findCompanions(shows, [user.id, ...followingIds]) : {},
  }
}

/** Companion rows come in pages of this many; the cap is a backstop, not a limit in practice. */
const COMPANION_PAGE = 1000
const COMPANION_ROW_LIMIT = 10_000

/**
 * For each show on the page, who else in the viewer's circle was in the room:
 * same Setlist.fm setlist, or same venue on the same date (which also catches
 * someone who logged the opener). One query for the whole page, matched here.
 * The query is paged in a stable order, so a busy circle can't push a real
 * match past a row cap.
 *
 * Includes the viewer's own private shows: "You were there too" is only ever
 * shown to the viewer, so nothing private leaks.
 */
async function findCompanions(
  shows: ShowWithSongs[],
  circle: string[],
): Promise<Record<string, Companion[]>> {
  if (shows.length === 0) return {}
  const supabase = await createClient()
  const dates = [...new Set(shows.map((s) => s.show_date))]

  type Row = {
    id: string
    short_id: string
    artist_name: string
    user_id: string
    show_date: string
    venue_city: string
    venue_name: string
    setlist_id: string | null
    profiles: { username: string; display_name: string | null } | null
  }
  const rows: Row[] = []
  for (let from = 0; from < COMPANION_ROW_LIMIT; from += COMPANION_PAGE) {
    const { data } = await supabase
      .from("shows")
      .select(
        "id, short_id, artist_name, user_id, show_date, venue_city, venue_name, setlist_id, profiles(username, display_name)",
      )
      .in("user_id", circle)
      .in("show_date", dates)
      .order("id")
      .range(from, from + COMPANION_PAGE - 1)
    const page = (data as Row[] | null) ?? []
    rows.push(...page)
    if (page.length < COMPANION_PAGE) break
  }

  const result: Record<string, Companion[]> = {}
  for (const show of shows) {
    const seen = new Set<string>([show.user_id])
    const matches: Companion[] = []
    for (const r of rows) {
      if (seen.has(r.user_id) || !r.profiles || r.show_date !== show.show_date) continue
      const sameSet = !!show.setlist_id && r.setlist_id === show.setlist_id
      if (!sameSet && !sameVenueName(r.venue_name, show.venue_name)) continue
      seen.add(r.user_id)
      matches.push({
        userId: r.user_id,
        href: showHref(r),
        username: r.profiles.username,
        displayName: r.profiles.display_name,
      })
    }
    if (matches.length > 0) result[show.id] = matches
  }
  return result
}
