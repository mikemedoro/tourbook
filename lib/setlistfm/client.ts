import type {
  SetlistFmArtistSearchResponse,
  SetlistFmSetlist,
  SetlistFmSetlistSearchResponse,
} from "@/types/setlistfm"

const BASE_URL = "https://api.setlist.fm/rest/1.0"

/** setlist.fm said slow down, and kept saying it through the retries. */
export class SetlistFmRateLimitError extends Error {
  constructor() {
    super("Setlist.fm rate limit")
  }
}

const RETRY_DELAYS = [700, 1500]

// setlist.fm allows about two requests a second per key, and a burst past it
// gets throttled for a while after. Calls leave this server at most one per
// GAP_MS, so a quick run of searches queues briefly instead of tripping it.
// In memory, so per server instance: fine at beta traffic.
const GAP_MS = 550
let nextSlot = 0

async function takeSlot() {
  const now = Date.now()
  const slot = Math.max(now, nextSlot)
  nextSlot = slot + GAP_MS
  if (slot > now) await new Promise((resolve) => setTimeout(resolve, slot - now))
}

/**
 * fetch, spaced out (see takeSlot) and retried when setlist.fm still answers
 * 429. Throws SetlistFmRateLimitError once the retries run out.
 */
async function setlistFmFetch(
  url: string,
  init: RequestInit & { next?: { revalidate: number } },
): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    await takeSlot()
    const res = await fetch(url, init)
    if (res.status !== 429) return res
    if (attempt >= RETRY_DELAYS.length) throw new SetlistFmRateLimitError()
    const retryAfter = Number(res.headers.get("retry-after"))
    const wait = retryAfter > 0 ? retryAfter * 1000 : RETRY_DELAYS[attempt]
    await new Promise((resolve) => setTimeout(resolve, Math.min(wait, 3000)))
  }
}

function headers() {
  return {
    "x-api-key": process.env.SETLISTFM_API_KEY!,
    Accept: "application/json",
  }
}

export async function searchArtists(query: string, page = 1) {
  // setlist.fm sorts by name unless told otherwise, which buries the artist
  // you typed under every collab that mentions them.
  const params = new URLSearchParams({ artistName: query, p: String(page), sort: "relevance" })
  const res = await setlistFmFetch(`${BASE_URL}/search/artists?${params}`, {
    headers: headers(),
    next: { revalidate: 3600 },
  })

  if (!res.ok) {
    if (res.status === 404) return { artist: [], total: 0, itemsPerPage: 20, page }
    throw new Error(`Setlist.fm search/artists failed: ${res.status}`)
  }

  return res.json() as Promise<SetlistFmArtistSearchResponse>
}

export async function getArtistSetlists(mbid: string, page = 1) {
  const params = new URLSearchParams({ p: String(page) })
  const res = await setlistFmFetch(`${BASE_URL}/artist/${mbid}/setlists?${params}`, {
    headers: headers(),
    next: { revalidate: 3600 },
  })

  if (!res.ok) {
    if (res.status === 404) return { setlist: [], total: 0, itemsPerPage: 20, page }
    throw new Error(`Setlist.fm artist setlists failed: ${res.status}`)
  }

  return res.json() as Promise<SetlistFmSetlistSearchResponse>
}

/**
 * One setlist. Cached for a day, since most are settled by then; `fresh`
 * skips the cache, for refreshing a setlist people are still filling in.
 */
export async function getSetlist(setlistId: string, { fresh = false } = {}) {
  const res = await setlistFmFetch(`${BASE_URL}/setlist/${setlistId}`, {
    headers: headers(),
    ...(fresh ? { cache: "no-store" as const } : { next: { revalidate: 86400 } }),
  })

  if (!res.ok) {
    if (res.status === 404) return null
    throw new Error(`Setlist.fm setlist fetch failed: ${res.status}`)
  }

  return res.json() as Promise<SetlistFmSetlist>
}

export async function getVenueSetlists(venueId: string, date: string) {
  // date is in DD-MM-YYYY format (matches setlist.eventDate)
  const params = new URLSearchParams({ venueId, date, p: "1" })
  const res = await setlistFmFetch(`${BASE_URL}/search/setlists?${params}`, {
    headers: headers(),
    next: { revalidate: 3600 },
  })

  if (!res.ok) {
    if (res.status === 404) return { setlist: [], total: 0, itemsPerPage: 20, page: 1 }
    throw new Error(`Setlist.fm venue setlists failed: ${res.status}`)
  }

  return res.json() as Promise<SetlistFmSetlistSearchResponse>
}

export async function searchSetlists(params: {
  artistName?: string
  artistMbid?: string
  cityName?: string
  year?: number
  venueName?: string
  /** dd-MM-yyyy, as setlist.fm writes it */
  date?: string
  page?: number
}) {
  const query = new URLSearchParams()
  if (params.artistName) query.set("artistName", params.artistName)
  if (params.artistMbid) query.set("artistMbid", params.artistMbid)
  if (params.cityName) query.set("cityName", params.cityName)
  if (params.year) query.set("year", String(params.year))
  if (params.venueName) query.set("venueName", params.venueName)
  if (params.date) query.set("date", params.date)
  query.set("p", String(params.page ?? 1))

  const res = await setlistFmFetch(`${BASE_URL}/search/setlists?${query}`, {
    headers: headers(),
    next: { revalidate: 3600 },
  })

  if (!res.ok) {
    if (res.status === 404) return { setlist: [], total: 0, itemsPerPage: 20, page: 1 }
    throw new Error(`Setlist.fm search/setlists failed: ${res.status}`)
  }

  return res.json() as Promise<SetlistFmSetlistSearchResponse>
}
