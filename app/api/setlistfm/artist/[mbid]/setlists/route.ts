import { NextResponse } from "next/server"

import { getArtistSetlists, searchSetlists, SetlistFmRateLimitError } from "@/lib/setlistfm/client"
import type { SetlistFmSetlist } from "@/types/setlistfm"

/**
 * One artist's setlists, newest first, 20 a page. `year` narrows to one year;
 * `q` searches setlist.fm by venue name and by city (one text box covers
 * both), so an old night is found without paging back to it. `date`
 * (yyyy-MM-dd) puts that night's setlists first on page 1, wherever they'd
 * otherwise fall in the list.
 */
export async function GET(request: Request, { params }: { params: Promise<{ mbid: string }> }) {
  const { mbid } = await params
  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get("page") ?? "1")
  const yearParam = searchParams.get("year")
  const year = yearParam && /^\d{4}$/.test(yearParam) ? Number(yearParam) : undefined
  const q = searchParams.get("q")?.trim()
  const dateParam = searchParams.get("date")
  const date = page === 1 && dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : null

  try {
    if (q) {
      const base = { artistMbid: mbid, year, page }
      const [byVenue, byCity] = await Promise.all([
        searchSetlists({ ...base, venueName: q }),
        searchSetlists({ ...base, cityName: q }),
      ])
      const seen = new Set<string>()
      const setlist = [...byVenue.setlist, ...byCity.setlist]
        .filter((s) => !seen.has(s.id) && seen.add(s.id))
        .sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
      return NextResponse.json({
        setlist,
        hasMore: byVenue.setlist.length === 20 || byCity.setlist.length === 20,
      })
    }

    const [data, onDate] = await Promise.all([
      year ? searchSetlists({ artistMbid: mbid, year, page }) : getArtistSetlists(mbid, page),
      date ? searchSetlists({ artistMbid: mbid, date: date.split("-").reverse().join("-") }) : null,
    ])
    const pinned = onDate?.setlist ?? []
    const pinnedIds = new Set(pinned.map((s) => s.id))
    return NextResponse.json({
      setlist: [...pinned, ...data.setlist.filter((s) => !pinnedIds.has(s.id))],
      hasMore: data.setlist.length === 20,
    })
  } catch (err) {
    if (err instanceof SetlistFmRateLimitError) {
      return NextResponse.json({ error: "Setlist.fm is busy" }, { status: 429 })
    }
    console.error(err)
    return NextResponse.json({ error: "Failed to fetch setlists" }, { status: 502 })
  }
}

/** dd-MM-yyyy → yyyy-MM-dd, so dates sort as strings. */
function sortKey(s: SetlistFmSetlist) {
  const [d, m, y] = s.eventDate.split("-")
  return `${y}-${m}-${d}`
}
