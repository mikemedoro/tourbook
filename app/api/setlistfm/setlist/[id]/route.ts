import { NextResponse } from "next/server"

import { getSetlist, SetlistFmRateLimitError } from "@/lib/setlistfm/client"

/** One setlist. `fresh=1` skips the day-long cache, for refreshing a show's songs. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const fresh = new URL(request.url).searchParams.get("fresh") === "1"

  try {
    const data = await getSetlist(id, { fresh })
    if (!data) return NextResponse.json({ error: "Setlist not found" }, { status: 404 })
    return NextResponse.json(data)
  } catch (err) {
    if (err instanceof SetlistFmRateLimitError) {
      return NextResponse.json({ error: "Setlist.fm is busy" }, { status: 429 })
    }
    console.error(err)
    return NextResponse.json({ error: "Failed to fetch setlist" }, { status: 502 })
  }
}
