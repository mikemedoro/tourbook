import { artistKey, cleanArtistName } from "@/lib/artist-tally"
import type { ArchiveRow } from "@/lib/queries/profile"
import { showHref } from "@/lib/show-url"

/**
 * The archive as a catalogue. Pure functions, no I/O: the server builds the
 * entries once, and the client browser derives its indexes from them.
 */

export type ArchiveEntry = {
  id: string
  href: string
  /** Lifetime number: 1 for the first show, counting the shows this viewer can see. */
  no: number
  date: string
  year: number
  artist: string
  artistKey: string
  otherActs: string | null
  venue: string
  venueKey: string
  /** Just the city, for tight rows: "Philadelphia". */
  cityName: string
  /** City with region, for the Cities index: "Philadelphia, Pennsylvania". */
  city: string
  cityKey: string
  rating: number | null
  isPrivate: boolean
}

export type IndexKind = "artist" | "venue" | "city"

export type IndexRow = {
  kind: IndexKind
  key: string
  label: string
  /** Secondary line: a venue's city, a city's venue count. */
  detail: string | null
  count: number
  lastSeen: string
}

const fold = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase()

/**
 * "Philadelphia, PA" or "Berlin, Germany": state when there is one, else
 * country. Missing parts are left out, so no city gives just "PA", and nothing
 * at all gives "".
 */
export function cityLabel(row: Pick<ArchiveRow, "venue_city" | "venue_state" | "venue_country">) {
  const city = row.venue_city?.trim()
  const region = row.venue_state?.trim() || row.venue_country?.trim()
  return [city, region].filter(Boolean).join(", ")
}

/** Rows arrive oldest first; numbering follows that order. */
export function buildArchive(rows: ArchiveRow[]): ArchiveEntry[] {
  return rows.map((r, i) => {
    const city = cityLabel(r)
    return {
      id: r.id,
      href: showHref(r),
      no: i + 1,
      date: r.show_date,
      year: Number(r.show_date.slice(0, 4)),
      artist: cleanArtistName(r.artist_name),
      artistKey: artistKey(r.artist_name, r.artist_mbid),
      otherActs: r.other_acts?.trim() || null,
      venue: r.venue_name.trim(),
      venueKey: `${fold(r.venue_name)}|${fold(r.venue_city ?? "")}`,
      cityName: r.venue_city?.trim() ?? "",
      city,
      // No city means no city: these shows don't count toward Cities or appear in its index
      cityKey: r.venue_city?.trim() ? fold(city) : "",
      rating: r.overall_rating,
      isPrivate: !r.is_public,
    }
  })
}

export function archiveFacts(entries: ArchiveEntry[]) {
  return {
    shows: entries.length,
    artists: new Set(entries.map((e) => e.artistKey)).size,
    venues: new Set(entries.map((e) => e.venueKey)).size,
    cities: new Set(entries.map((e) => e.cityKey).filter(Boolean)).size,
    since: entries.length ? Math.min(...entries.map((e) => e.year)) : null,
  }
}

/**
 * Artists, venues or cities with how often each was seen. The label comes from
 * the most recent show, so a corrected spelling wins over an older one.
 */
export function buildIndex(entries: ArchiveEntry[], kind: IndexKind): IndexRow[] {
  const rows = new Map<string, IndexRow & { venues?: Set<string> }>()

  for (const e of entries) {
    const key = kind === "artist" ? e.artistKey : kind === "venue" ? e.venueKey : e.cityKey
    if (!key) continue
    const label = kind === "artist" ? e.artist : kind === "venue" ? e.venue : e.city
    const row = rows.get(key)
    if (!row) {
      rows.set(key, {
        kind,
        key,
        label,
        detail: kind === "venue" ? e.cityName : null,
        count: 1,
        lastSeen: e.date,
        venues: kind === "city" ? new Set([e.venueKey]) : undefined,
      })
      continue
    }
    row.count += 1
    row.venues?.add(e.venueKey)
    if (e.date >= row.lastSeen) {
      row.lastSeen = e.date
      row.label = label
      if (kind === "venue") row.detail = e.cityName
    }
  }

  return [...rows.values()]
    .map(({ venues, ...row }) =>
      venues ? { ...row, detail: `${venues.size} ${venues.size === 1 ? "venue" : "venues"}` } : row,
    )
    .sort((a, b) => b.count - a.count || b.lastSeen.localeCompare(a.lastSeen))
}

/** Free-text match across artist, the rest of the bill, venue and city. */
export function matchesQuery(e: ArchiveEntry, query: string) {
  const q = fold(query)
  if (!q) return true
  return [e.artist, e.otherActs ?? "", e.venue, e.city].some((s) => fold(s).includes(q))
}
