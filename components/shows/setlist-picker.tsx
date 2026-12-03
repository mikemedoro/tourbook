"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Loader2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatShowDateLong } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { SetlistFmSetlist } from "@/types/setlistfm"

interface SetlistPickerProps {
  mbid: string
  /** The form's date (yyyy-MM-dd), if filled in: the list opens on its year, that night first. */
  showDate?: string
  /** Setlists the user has already logged, each with its show's URL. */
  logged?: ReadonlyMap<string, string>
  onSelect: (setlist: SetlistFmSetlist) => void
}

/** setlist.fm's dd-MM-yyyy → yyyy-MM-dd. */
function isoDate(eventDate: string) {
  const [day, month, year] = eventDate.split("-")
  return `${year}-${month}-${day}`
}

const YEAR = /^\d{4}$/
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

class SetlistsError extends Error {
  constructor(readonly status: number) {
    super(`setlists ${status}`)
  }
}

function failure(err: unknown): "busy" | "down" {
  if (err instanceof SetlistsError && err.status === 429) return "busy"
  console.error(err)
  return "down"
}

type Results = {
  key: string
  setlists: SetlistFmSetlist[]
  hasMore: boolean
  page: number
  /** "busy": setlist.fm's rate limit; "down": anything else */
  failed?: "busy" | "down"
}

/**
 * Browse one artist's setlists from setlist.fm. Mount it with key={mbid}, so
 * a new artist starts from a clean list. Year and venue/city both search
 * setlist.fm itself, not just the rows already loaded, so an old night is a
 * search away rather than pages of "Load more".
 */
export function SetlistPicker({ mbid, showDate, logged, onSelect }: SetlistPickerProps) {
  const [selected, setSelected] = useState<string | null>(null)

  // The search follows the form's date until a setlist is picked (picking
  // fills the date itself) or a year is typed
  const [heldDate, setHeldDate] = useState<string | null>(null)
  const searchDate = heldDate ?? (showDate && ISO_DATE.test(showDate) ? showDate : "")
  const dateYear = searchDate.slice(0, 4)
  const [typedYear, setTypedYear] = useState<string | null>(null)
  const yearInput = typedYear ?? dateYear
  const year = YEAR.test(yearInput) ? yearInput : null

  const [textInput, setTextInput] = useState("")
  const [q, setQ] = useState("")
  const textDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Results remember which search they answer; while they don't match the
  // current one, a search is in flight. A late answer to an old search is dropped.
  const [attempt, setAttempt] = useState(0)
  const pinDate = !q && searchDate.startsWith(year ?? "-") ? searchDate : ""
  const searchKey = `${year ?? ""}|${q}|${pinDate}|${attempt}`
  const [results, setResults] = useState<Results | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const latestKey = useRef(searchKey)

  async function fetchPage(pageNum: number) {
    const params = new URLSearchParams({ page: String(pageNum) })
    if (year) params.set("year", year)
    if (q) params.set("q", q)
    // Ask for the form's night by date too, so it's found even deep in a busy year
    if (pageNum === 1 && pinDate) params.set("date", pinDate)
    const res = await fetch(`/api/setlistfm/artist/${mbid}/setlists?${params}`)
    if (!res.ok) throw new SetlistsError(res.status)
    return (await res.json()) as { setlist: SetlistFmSetlist[]; hasMore: boolean }
  }

  useEffect(() => {
    latestKey.current = searchKey
    let current = true
    fetchPage(1)
      .then((data) => {
        if (current)
          setResults({ key: searchKey, setlists: data.setlist, hasMore: data.hasMore, page: 1 })
      })
      .catch((err) => {
        const failed = failure(err)
        if (current) setResults({ key: searchKey, setlists: [], hasMore: false, page: 1, failed })
      })
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mbid, searchKey])

  const loading = results?.key !== searchKey
  const setlists = results?.setlists ?? []
  const failed = loading ? undefined : results?.failed

  async function loadMore() {
    if (!results) return
    const key = searchKey
    setLoadingMore(true)
    try {
      const data = await fetchPage(results.page + 1)
      if (latestKey.current !== key) return
      setResults((prev) => {
        if (!prev || prev.key !== key) return prev
        const have = new Set(prev.setlists.map((s) => s.id))
        return {
          ...prev,
          setlists: [...prev.setlists, ...data.setlist.filter((s) => !have.has(s.id))],
          hasMore: data.hasMore,
          page: prev.page + 1,
        }
      })
    } catch (err) {
      toast.error(
        failure(err) === "busy"
          ? "Setlist.fm needs a breather. Try again in a sec."
          : "Couldn’t load more setlists. Try again?",
      )
    } finally {
      setLoadingMore(false)
    }
  }

  function handleYearChange(val: string) {
    setTypedYear(val)
  }

  function handleTextChange(val: string) {
    setTextInput(val)
    if (textDebounce.current) clearTimeout(textDebounce.current)
    // setlist.fm matches whole names only ("philadel" finds nothing), so wait
    // for a pause in typing, and skip fragments too short to be a name
    const next = val.trim()
    if (next !== "" && next.length < 3) return
    textDebounce.current = setTimeout(() => setQ(next), 800)
  }

  function clearText() {
    if (textDebounce.current) clearTimeout(textDebounce.current)
    setTextInput("")
    setQ("")
  }

  function handleSelect(setlist: SetlistFmSetlist) {
    setSelected(setlist.id)
    // Picking fills the form's date; hold the search so the list doesn't jump under you
    setHeldDate(searchDate)
    setTypedYear(yearInput)
    onSelect(setlist)
  }

  // The night that matches the form's date goes first
  const exact = showDate ? setlists.filter((s) => isoDate(s.eventDate) === showDate) : []
  const ordered = exact.length
    ? [...exact, ...setlists.filter((s) => !exact.includes(s))]
    : setlists

  const scope = [year, q && `“${q}”`].filter(Boolean).join(", ")

  return (
    <div className="flex flex-col gap-3">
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
            placeholder="Venue or city name…"
            aria-label="Search by venue or city"
            value={textInput}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={(e) => {
              // Enter searches now, and mustn't submit the log form
              if (e.key !== "Enter") return
              e.preventDefault()
              if (textDebounce.current) clearTimeout(textDebounce.current)
              setQ(textInput.trim())
            }}
            className="pr-8"
          />
          {textInput && (
            <button
              type="button"
              onClick={clearText}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {loading && setlists.length === 0 && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Digging up setlists…
        </p>
      )}

      {failed && (
        <p className="text-sm text-muted-foreground">
          {failed === "busy" ? "Setlist.fm needs a breather." : "Couldn’t reach setlist.fm."}{" "}
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="ink-link">
            Try again
          </button>
        </p>
      )}

      {!loading && !failed && setlists.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No setlists found{scope ? ` for ${scope}` : ""}.
        </p>
      )}

      {ordered.length > 0 && (
        <ul
          aria-busy={loading}
          className={cn(
            "max-h-96 divide-y overflow-y-auto border border-rule bg-popover transition-opacity",
            loading && "opacity-60",
          )}
        >
          {ordered.map((s) => {
            const songCount = s.sets.set.reduce((acc, set) => acc + set.song.length, 0)
            const isYourDate = exact.includes(s)
            const loggedHref = logged?.get(s.id)
            const row = cn(
              "grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 border-l-2 px-3 py-2.5 text-left transition-colors focus-visible:bg-muted focus-visible:outline-none",
              selected === s.id && !loggedHref
                ? "border-signal bg-muted"
                : "border-transparent hover:bg-muted",
            )
            const details = (
              <>
                <span className="font-mono text-meta uppercase">
                  {formatShowDateLong(isoDate(s.eventDate))}
                  {loggedHref ? (
                    <span className="ml-2 text-signal">Logged · See your show</span>
                  ) : (
                    isYourDate && <span className="ml-2 text-signal">Your date</span>
                  )}
                </span>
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
              </>
            )
            return (
              <li key={s.id}>
                {loggedHref ? (
                  // Already in the user's log: open that show rather than log it again
                  <Link href={loggedHref} className={row}>
                    {details}
                  </Link>
                ) : (
                  <button
                    type="button"
                    aria-pressed={selected === s.id}
                    onClick={() => handleSelect(s)}
                    className={row}
                  >
                    {details}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {!loading && results?.hasMore && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadMore}
          disabled={loadingMore}
          className="self-start"
        >
          {loadingMore && <Loader2 className="animate-spin" />}
          {loadingMore ? "Loading…" : "Load more"}
        </Button>
      )}
    </div>
  )
}
