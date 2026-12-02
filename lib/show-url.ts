import type { Show } from "@/types/database"

/**
 * Show URLs: /show/brand-new-philadelphia-2026-10-16-k3x9q2
 *
 * The six characters at the end are the key (shows.short_id). The words in
 * front are rebuilt from the show every time, so editing the date or a typo in
 * the city changes the URL, and the page redirects anything stale to it. Old
 * /show/<uuid> links are still accepted and redirected the same way.
 */

export type ShowUrlFields = Pick<
  Show,
  "short_id" | "artist_name" | "venue_city" | "venue_name" | "show_date"
>

/** Matches the database check on shows.short_id. */
const SHORT_ID = /^[23456789abcdefghjkmnpqrstuvwxyz]{6}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Longest run of words taken from the artist name, so URLs stay pasteable. */
const ARTIST_SLUG_MAX = 40

function slugify(text: string, max = Infinity) {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
  if (slug.length <= max) return slug
  // Cut at a word boundary rather than mid-word
  const cut = slug.slice(0, max + 1)
  return cut.slice(0, cut.lastIndexOf("-") > 0 ? cut.lastIndexOf("-") : max)
}

export function showSlug(show: Omit<ShowUrlFields, "short_id">) {
  const place = show.venue_city?.trim() || show.venue_name
  return (
    [slugify(show.artist_name, ARTIST_SLUG_MAX), slugify(place), show.show_date]
      .filter(Boolean)
      .join("-") || "show"
  )
}

export function showHref(show: ShowUrlFields) {
  return `/show/${showSlug(show)}-${show.short_id}`
}

export type ShowKey = { column: "id"; value: string } | { column: "short_id"; value: string }

/**
 * What a /show/[id] segment refers to: a legacy uuid, or a slug ending in a
 * short id. Null for anything else, so it never reaches Postgres as a bad cast.
 */
export function parseShowKey(segment: string): ShowKey | null {
  // Next hands params over already decoded
  const key = segment.toLowerCase()
  if (UUID.test(key)) return { column: "id", value: key }
  const shortId = key.slice(key.lastIndexOf("-") + 1)
  return SHORT_ID.test(shortId) ? { column: "short_id", value: shortId } : null
}
