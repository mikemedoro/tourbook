"use client"

import { useRef, useState } from "react"
import { Loader2, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SetlistFmSetlist } from "@/types/setlistfm"

interface SetlistPickerProps {
  mbid: string
  onSelect: (setlist: SetlistFmSetlist) => void
}

export function SetlistPicker({ mbid, onSelect }: SetlistPickerProps) {
  const [setlists, setSetlists] = useState<SetlistFmSetlist[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  // Filters
  const [yearInput, setYearInput] = useState("")
  const [activeYear, setActiveYear] = useState<string | null>(null)
  const [textFilter, setTextFilter] = useState("")
  const yearDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  async function load(pageNum = 1, year?: string) {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(pageNum) })
      if (year) params.set("year", year)
      const res = await fetch(`/api/setlistfm/artist/${mbid}/setlists?${params}`)
      const data = await res.json()
      const fetched: SetlistFmSetlist[] = data.setlist ?? []
      setSetlists((prev) => (pageNum === 1 ? fetched : [...prev, ...fetched]))
      setLoaded(true)
      setPage(pageNum)
      setHasMore(fetched.length === 20)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  // Debounce year input: trigger fetch only when a full 4-digit year is typed
  function handleYearChange(val: string) {
    setYearInput(val)
    if (yearDebounceRef.current) clearTimeout(yearDebounceRef.current)
    if (val === "") {
      setActiveYear(null)
      setLoaded(false)
      load(1)
    } else if (val.length === 4 && /^\d{4}$/.test(val)) {
      yearDebounceRef.current = setTimeout(() => {
        setActiveYear(val)
        setLoaded(false)
        load(1, val)
      }, 600)
    }
  }

  function handleSelect(setlist: SetlistFmSetlist) {
    setSelected(setlist.id)
    onSelect(setlist)
  }

  function formatDate(dateStr: string) {
    const [day, month, year] = dateStr.split("-")
    // "Fri 16 Oct 2026", the same date form as the feed
    return new Date(Date.UTC(+year, +month - 1, +day))
      .toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
      .replace(/,/g, "")
  }

  const filtered = textFilter.trim()
    ? setlists.filter((s) => {
        const q = textFilter.toLowerCase()
        return (
          s.venue.name.toLowerCase().includes(q) ||
          s.venue.city.name.toLowerCase().includes(q) ||
          (s.tour?.name.toLowerCase().includes(q) ?? false)
        )
      })
    : setlists

  return (
    <div className="flex flex-col gap-3">
      {!loaded && (
        <Button
          type="button"
          variant="outline"
          onClick={() => load(1)}
          disabled={loading}
          className="self-start"
        >
          {loading && <Loader2 className="animate-spin" />}
          {loading ? "Loading setlists…" : "Browse setlists"}
        </Button>
      )}

      {loaded && (
        <div className="flex gap-2">
          <Input
            type="number"
            placeholder="Year"
            value={yearInput}
            onChange={(e) => handleYearChange(e.target.value)}
            aria-label="Year"
            className="w-24"
            min={1960}
            max={new Date().getFullYear()}
          />
          <div className="relative flex-1">
            <Input
              placeholder="Filter by venue or city…"
              aria-label="Filter by venue or city"
              value={textFilter}
              onChange={(e) => setTextFilter(e.target.value)}
              className="pr-8"
            />
            {textFilter && (
              <button
                type="button"
                onClick={() => setTextFilter("")}
                aria-label="Clear filter"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {loaded && setlists.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No setlists found{activeYear ? ` for ${activeYear}` : ""}.
        </p>
      )}

      {loaded && setlists.length > 0 && filtered.length === 0 && (
        <p className="text-sm text-muted-foreground">No results match your filter.</p>
      )}

      {filtered.length > 0 && (
        <ul className="max-h-96 divide-y overflow-y-auto border border-rule bg-popover">
          {filtered.map((s) => {
            const songCount = s.sets.set.reduce((acc, set) => acc + set.song.length, 0)
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={selected === s.id}
                  onClick={() => handleSelect(s)}
                  className={cn(
                    "grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 border-l-2 px-3 py-2.5 text-left transition-colors focus-visible:bg-muted focus-visible:outline-none",
                    selected === s.id
                      ? "border-signal bg-muted"
                      : "border-transparent hover:bg-muted",
                  )}
                >
                  <span className="font-mono text-meta uppercase">{formatDate(s.eventDate)}</span>
                  <span className="type-label">
                    {songCount} {songCount === 1 ? "song" : "songs"}
                  </span>
                  <span className="col-span-2 min-w-0 truncate">
                    {s.venue.name}
                    <span className="text-muted-foreground">, {s.venue.city.name}</span>
                  </span>
                  {s.tour && (
                    <span className="col-span-2 truncate text-sm text-muted-foreground">
                      {s.tour.name}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {loaded && hasMore && !textFilter && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => load(page + 1, activeYear ?? undefined)}
          disabled={loading}
          className="self-start"
        >
          {loading && <Loader2 className="animate-spin" />}
          {loading ? "Loading…" : "Load more"}
        </Button>
      )}
    </div>
  )
}
