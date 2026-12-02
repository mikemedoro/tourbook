import { cache } from "react"

import { createClient } from "@/lib/supabase/server"
import type { Profile, Show } from "@/types/database"

/** Every column the archive needs, and nothing heavier (no setlists, notes or photos). */
export type ArchiveRow = Pick<
  Show,
  | "id"
  | "short_id"
  | "artist_name"
  | "artist_mbid"
  | "other_acts"
  | "venue_name"
  | "venue_city"
  | "venue_state"
  | "venue_country"
  | "venue_lat"
  | "venue_lng"
  | "show_date"
  | "created_at"
  | "overall_rating"
  | "is_public"
>

export type FriendProfile = Pick<Profile, "id" | "username" | "display_name">

/**
 * Every fetcher here is wrapped in React's `cache()`.
 *
 * The page streams its sections in separate Suspense boundaries, and the
 * show page and metadata can ask for the same rows. Without memoization,
 * splitting the page into boundaries would silently multiply the queries.
 */

export const getCurrentUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
})

export const getProfileByUsername = cache(async (username: string) => {
  const supabase = await createClient()
  const { data } = await supabase.from("profiles").select("*").eq("username", username).single()
  return data as Profile | null
})

/**
 * The whole archive in one query: every show's facts, oldest first.
 *
 * The archive groups by year, numbers each show across a lifetime, and filters
 * by artist, venue or city, so it needs every row rather than a page of them.
 * Rows are small (no setlist, notes or photos): a few hundred
 * bytes each, so even a 1,000-show history is a modest payload.
 */
export const getArchiveRows = cache(async (profileId: string, includePrivate: boolean) => {
  const supabase = await createClient()
  let query = supabase
    .from("shows")
    .select(
      "id, short_id, artist_name, artist_mbid, other_acts, venue_name, venue_city, venue_state, venue_country, venue_lat, venue_lng, show_date, created_at, overall_rating, is_public",
    )
    .eq("user_id", profileId)
    .order("show_date", { ascending: true })
    .order("created_at", { ascending: true })
  if (!includePrivate) query = query.eq("is_public", true)
  const { data } = await query

  return (data as ArchiveRow[] | null) ?? []
})

export const getFollowLists = cache(async (profileId: string) => {
  const supabase = await createClient()
  type Relation = { profiles: FriendProfile | null }

  const [{ data: rawFollowing }, { data: rawFollowers }] = await Promise.all([
    supabase
      .from("follows")
      .select("profiles!following_id(id, username, display_name)")
      .eq("follower_id", profileId),
    supabase
      .from("follows")
      .select("profiles!follower_id(id, username, display_name)")
      .eq("following_id", profileId),
  ])

  const unwrap = (rows: Relation[] | null) =>
    (rows ?? []).map((r) => r.profiles).filter((p): p is FriendProfile => p !== null)

  return {
    following: unwrap(rawFollowing as Relation[] | null),
    followers: unwrap(rawFollowers as Relation[] | null),
  }
})

export const getIsFollowing = cache(async (currentUserId: string, profileId: string) => {
  const supabase = await createClient()
  const { data } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", currentUserId)
    .eq("following_id", profileId)
    .single()
  return !!data
})
