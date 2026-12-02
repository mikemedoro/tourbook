"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { X } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
  buildIndex,
  matchesQuery,
  type ArchiveEntry,
  type IndexKind,
  type IndexRow,
} from "@/lib/archive"
import { parseShowDate } from "@/lib/format"
import { cn } from "@/lib/utils"

type View = "shows" | "artists" | "venues" | "cities" | "map"
type Sort = "newest" | "oldest" | "rated"
type Selection = { kind: IndexKind; key: string; label: string } | null

const VIEW_LABELS: Record<View, string> = {
  shows: "Shows",
  artists: "Artists",
  venues: "Venues",
  cities: "Cities",
  map: "Map",
}

const INDEX_FOR: Record<"artists" | "venues" | "cities", IndexKind> = {
  artists: "artist",
  venues: "venue",
  cities: "city",
}

interface ArchiveBrowserProps {
  entries: ArchiveEntry[]
  /** Rendered as the Map view when the venue map is enabled. */
  map?: React.ReactNode
}

/**
 * The archive, browsed like a crew ledger: one table of shows with the column
 * heads set once, each year a full-width heading row, and indexes of artists,
 * venues and cities that each open back onto the shows behind them.
 */
export function ArchiveBrowser({ entries, map }: ArchiveBrowserProps) {
  const [view, setView] = useState<View>("shows")
  const [sort, setSort] = useState<Sort>("newest")
  const [query, setQuery] = useState("")
  const [selection, setSelection] = useState<Selection>(null)

  const views: View[] = ["shows", "artists", "venues", "cities", ...(map ? (["map"] as const) : [])]

  const filtered = useMemo(
    () =>
      entries.filter((e) => {
        if (selection) {
          const key =
            selection.kind === "artist"
              ? e.artistKey
              : selection.kind === "venue"
                ? e.venueKey
                : e.cityKey
          if (key !== selection.key) return false
        }
        return matchesQuery(e, query)
      }),
    [entries, selection, query],
  )

  function openIndexRow(row: IndexRow) {
    setSelection({ kind: row.kind, key: row.key, label: row.label })
    setQuery("")
    setView("shows")
    requestAnimationFrame(() =>
      document
        .getElementById("archive-top")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    )
  }

  return (
    <section aria-label="Shows" className="flex flex-col gap-12 sm:gap-16">
      {/* The controls, as one band above the list */}
      <div
        id="archive-top"
        className="flex scroll-mt-24 flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-6"
      >
        <div role="group" aria-label="View" className="flex shrink-0 gap-1.5 overflow-x-auto">
          {views.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "flex h-8 shrink-0 cursor-pointer items-center border px-3 font-mono text-meta-sm tracking-caps uppercase transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                view === v
                  ? "border-foreground bg-foreground text-background"
                  : "border-rule text-muted-foreground hover:text-foreground",
              )}
            >
              {VIEW_LABELS[v]}
            </button>
          ))}
        </div>

        {view === "shows" && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:justify-end lg:gap-6">
            {selection ? (
              <p className="flex h-9 min-w-0 items-center gap-2 border border-rule bg-card px-3 text-sm sm:w-72 lg:w-60">
                <span className="type-label">{selection.kind}</span>
                <span className="truncate font-semibold">{selection.label}</span>
                <button
                  type="button"
                  onClick={() => setSelection(null)}
                  aria-label={`Clear ${selection.kind} filter`}
                  className="-m-1 ml-auto cursor-pointer p-1 text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <X className="size-4" />
                </button>
              </p>
            ) : (
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter by artist, venue, or city"
                aria-label="Filter shows"
                className="h-9 border-rule bg-card sm:w-72 lg:w-60"
              />
            )}
            <SortSwitch value={sort} onChange={setSort} />
          </div>
        )}
      </div>

      {view === "shows" && (
        <ShowsView
          entries={filtered}
          total={entries.length}
          sort={sort}
          filtered={!!selection || !!query.trim()}
        />
      )}
      {(view === "artists" || view === "venues" || view === "cities") && (
        <IndexView entries={entries} kind={INDEX_FOR[view]} onOpen={openIndexRow} />
      )}
      {view === "map" && map}
    </section>
  )
}

/* ------------------------------------------------------------------------- */

function SortSwitch({ value, onChange }: { value: Sort; onChange: (s: Sort) => void }) {
  const options: { value: Sort; label: string }[] = [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    { value: "rated", label: "Top rated" },
  ]
  return (
    <div role="group" aria-label="Sort" className="flex shrink-0 items-center gap-4">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "cursor-pointer border-b-2 pb-1 font-mono text-meta-sm tracking-caps uppercase transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            value === o.value
              ? "border-signal text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------------- */

function ShowsView({
  entries,
  total,
  sort,
  filtered,
}: {
  entries: ArchiveEntry[]
  total: number
  sort: Sort
  filtered: boolean
}) {
  const countLine = filtered && (
    <p className="type-label" aria-live="polite">
      {entries.length} of {total} shows
    </p>
  )

  if (entries.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {countLine}
        <p className="border-t-3 border-foreground py-10 text-center text-muted-foreground">
          No shows match that.
        </p>
      </div>
    )
  }

  if (sort === "rated") {
    const rated = entries
      .filter((e) => e.rating !== null)
      .sort((a, b) => b.rating! - a.rating! || b.date.localeCompare(a.date))
    return (
      <div className="flex flex-col gap-3">
        {countLine}
        <div>
          <ColumnHeads />
          {rated.length === 0 ? (
            <p className="border-t-3 border-foreground py-10 text-center text-muted-foreground">
              Nothing rated yet.
            </p>
          ) : (
            <Ledger entries={rated} withYear className="border-t-3 border-foreground" />
          )}
        </div>
      </div>
    )
  }

  // Group by year in the chosen direction
  const ordered = sort === "newest" ? [...entries].reverse() : entries
  const groups: { year: number; entries: ArchiveEntry[] }[] = []
  for (const e of ordered) {
    const last = groups[groups.length - 1]
    if (last?.year === e.year) last.entries.push(e)
    else groups.push({ year: e.year, entries: [e] })
  }

  return (
    <div className="flex flex-col gap-3">
      {countLine}
      <div>
        <ColumnHeads />
        {groups.map((g) => (
          <YearGroup key={g.year} year={g.year} entries={g.entries} />
        ))}
      </div>
    </div>
  )
}

/**
 * One grid for the column heads and every row: date stub, show, where, rating.
 * Below md the Where column folds under the show, so rows keep three columns.
 */
const ROW_GRID =
  "grid grid-cols-[3.75rem_minmax(0,1fr)_auto] gap-x-4 md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,17rem)_3.5rem] md:gap-x-6"

function ColumnHeads() {
  return (
    <div aria-hidden="true" className={cn(ROW_GRID, "border-b border-rule pb-2.5")}>
      <span className="type-label">Date</span>
      <span className="type-label">Show</span>
      <span className="type-label max-md:hidden">Where</span>
      <span className="text-right type-label">Rating</span>
    </div>
  )
}

function YearGroup({ year, entries }: { year: number; entries: ArchiveEntry[] }) {
  const headingId = `year-${year}-heading`
  return (
    // Room between years so each reads as its own block; the first sits under the column heads
    <section aria-labelledby={headingId} className="mt-10 first-of-type:mt-0 sm:mt-14">
      <div className="flex items-baseline gap-4 border-b-3 border-foreground pt-7 pb-3">
        <h2 id={headingId} className="type-title text-4xl leading-none font-extrabold tabular-nums">
          {year}
        </h2>
        <span className="type-label">
          {entries.length} {entries.length === 1 ? "show" : "shows"}
        </span>
      </div>
      <Ledger entries={entries} />
    </section>
  )
}

/** The ruled list of shows. Each row opens the show. */
function Ledger({
  entries,
  withYear = false,
  className,
}: {
  entries: ArchiveEntry[]
  withYear?: boolean
  className?: string
}) {
  return (
    <ol className={className}>
      {entries.map((e) => {
        const d = parseShowDate(e.date)
        const day = d.toLocaleDateString("en-US", { day: "2-digit" })
        const month = d.toLocaleDateString("en-US", { month: "short" }).toUpperCase()
        const yy = `\u2019${String(d.getFullYear()).slice(2)}`
        const longDate = d.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        })

        return (
          <li
            key={e.id}
            className={cn(
              ROW_GRID,
              "relative min-h-19 items-center border-b py-3 transition-colors has-[a:hover]:bg-card",
            )}
          >
            {/* The date stub */}
            <time
              dateTime={e.date}
              className="flex flex-col items-start border-l border-rule pl-3 md:pl-3.5"
            >
              <span className="sr-only">{longDate}</span>
              {/* Month over day, the way an American calendar reads */}
              <span aria-hidden="true" className="mb-1 type-label">
                {month}
                {withYear && ` ${yy}`}
              </span>
              <span
                aria-hidden="true"
                className="font-mono text-2xl leading-none font-bold tabular-nums"
              >
                {day}
              </span>
            </time>

            <div className="min-w-0">
              <Link
                href={e.href}
                className="type-headliner text-xl leading-tight outline-none after:absolute after:inset-0 hover:text-signal focus-visible:text-signal"
              >
                {e.artist}
              </Link>
              {e.otherActs && (
                <span className="mt-1 block truncate text-sm text-muted-foreground max-md:hidden">
                  with {e.otherActs}
                </span>
              )}
              {/* Phones: where folds under the show */}
              <span className="mt-1 block truncate text-sm text-muted-foreground md:hidden">
                {e.cityName ? `${e.venue}, ${e.cityName}` : e.venue}
              </span>
            </div>

            <div className="min-w-0 max-md:hidden">
              <span className="block truncate">{e.venue}</span>
              {e.city && (
                <span className="mt-1 block truncate text-sm text-muted-foreground">{e.city}</span>
              )}
            </div>

            <span className="flex flex-col items-end gap-1 text-right">
              {/* Overall rating, written as a score so it can't be read as a count */}
              <span className="font-mono text-base font-bold tabular-nums">
                {e.rating !== null ? (
                  <>
                    {e.rating}
                    <span className="font-normal text-label">/5</span>
                    <span className="sr-only"> rating</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className="font-normal text-label">
                      —
                    </span>
                    <span className="sr-only">Not rated</span>
                  </>
                )}
              </span>
              {e.isPrivate && <span className="type-label">Private</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/* ------------------------------------------------------------------------- */

function IndexView({
  entries,
  kind,
  onOpen,
}: {
  entries: ArchiveEntry[]
  kind: IndexKind
  onOpen: (row: IndexRow) => void
}) {
  const rows = useMemo(() => buildIndex(entries, kind), [entries, kind])
  const noun = { artist: "artists", venue: "venues", city: "cities" }[kind]

  return (
    <div className="flex flex-col gap-3">
      <p className="type-label">
        {rows.length} {noun} · most seen first
      </p>
      <ol className="border-t-3 border-foreground">
        {rows.map((r) => (
          <li key={r.key} className="border-b">
            <button
              type="button"
              onClick={() => onOpen(r)}
              className="grid min-h-16 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3 text-left transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-inset"
            >
              <span className="min-w-0">
                <span
                  className={cn(
                    "block truncate",
                    kind === "artist" ? "type-headliner text-xl" : "text-base font-semibold",
                  )}
                >
                  {r.label}
                </span>
                {r.detail && (
                  <span className="block truncate text-sm text-muted-foreground">{r.detail}</span>
                )}
              </span>
              <span className="text-right font-mono text-meta whitespace-nowrap tabular-nums">
                {r.count} {r.count === 1 ? "show" : "shows"}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  )
}
