import type { ArchiveEntry } from "@/lib/archive"
import { parseShowDate } from "@/lib/format"

/**
 * Ticket stubs for the shoebox: everything about a stub that's made up rather
 * than logged (its paper colour, how it tore, where it landed in the box) comes
 * from a random generator seeded with the show's id, so a stub looks the same
 * every time it's drawn, on the server and in the browser.
 */

export type Ticket = {
  id: string
  href: string
  /** Lifetime show number: No. 001 is the first show. Null while it's unknown. */
  no: number | null
  /** yyyy-MM-dd */
  date: string
  artist: string
  support: string | null
  venue: string
  city: string
  weekday: string
  day: string
  month: string
  year: string
  paper: string
  /** clip-path for the torn edge where the stub was ripped off */
  tear: string
}

/**
 * The printed ticket is 460 × 186 px. The perforation sits at about x 353, and
 * the tear wanders between TEAR_FROM and TEAR_TO, leaving a sliver of the
 * stub's printing; ticket-stub.module.css draws to these numbers.
 */
const PAPER_H = 186
const TEAR_FROM = 361
const TEAR_TO = 376

/** Pastel card stock, a little dusty so it sits on the dark page without glowing. */
export const PAPERS = [
  "#e9dcc0", // manila
  "#efc6b4", // salmon
  "#c4d8e6", // powder blue
  "#cfe0bd", // mint
  "#dccbe6", // lilac
  "#efdf9e", // butter
] as const

/** mulberry32 seeded with an FNV-1a hash of a string. */
export function seededRandom(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * The usher's tear, as a clip-path: straight on three sides, ragged down the
 * right just past the perforation, where the stub was ripped away. A random
 * walk, so the edge wanders like torn card rather than zigzagging evenly.
 * Measured in px on the full-width stub (see ticket-stub.module.css).
 */
function tearPath(rand: () => number) {
  const points = ["0 0"]
  let x = TEAR_FROM + rand() * (TEAR_TO - TEAR_FROM)
  for (let y = 0; y < PAPER_H; y += 2 + rand() * 5) {
    points.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`)
    x = clamp(x + (rand() - 0.5) * 5, TEAR_FROM, TEAR_TO)
  }
  points.push(`${x.toFixed(1)}px ${PAPER_H}px`, `0 ${PAPER_H}px`)
  return `polygon(${points.join(", ")})`
}

/**
 * Shows worth a stamp on their stub: the first, the 10th, the 25th, then
 * every 50th. Null for every other show, and while the number is unknown.
 */
export function milestone(no: number | null) {
  if (no === null) return null
  if (no === 1) return "First show"
  if (no === 10 || no === 25 || no % 50 === 0) return `${ordinal(no)} show`
  return null
}

function ordinal(n: number) {
  const tens = n % 100
  const suffix =
    tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")
  return `${n}${suffix}`
}

/** What a stub prints: an archive entry, or the same fields from a single show. */
export type TicketSource = Pick<
  ArchiveEntry,
  "id" | "href" | "date" | "artist" | "otherActs" | "venue" | "cityName"
> & { no: number | null }

export function toTicket(entry: TicketSource): Ticket {
  const rand = seededRandom(entry.id)
  const date = parseShowDate(entry.date)
  return {
    id: entry.id,
    href: entry.href,
    no: entry.no,
    date: entry.date,
    artist: entry.artist,
    support: entry.otherActs,
    venue: entry.venue,
    city: entry.cityName,
    weekday: date.toLocaleDateString("en-US", { weekday: "long" }),
    day: String(date.getDate()),
    month: date.toLocaleDateString("en-US", { month: "short" }),
    year: String(date.getFullYear()),
    paper: PAPERS[Math.floor(rand() * PAPERS.length)],
    tear: tearPath(rand),
  }
}

/* --- The box ------------------------------------------------------------- */

/** A torn stub's size in board units (the board is scaled to fit its container). */
export const TICKET_W = 378
export const TICKET_H = PAPER_H

export type Placement = { x: number; y: number; r: number; z: number }

export type Layout = { placements: Placement[]; height: number }

const ROW_STEP = 118
const TIDY_GAP = 24
const PAD = 40
/** Widest gap between scatter columns: a stub plus a little, so neighbours still touch. */
const COL_STEP = TICKET_W + 60
/** The board runs to the window's edges; dealt stubs keep this far in from them. */
const EDGE = 24

/**
 * Board width in units. Wide screens get a board as wide as the screen, at
 * full size; narrower ones a fixed board scaled down to fit: one column on
 * phones, so stubs stay readable.
 */
export function boardWidth(containerWidth: number) {
  if (containerWidth < 640) return 560
  return Math.max(1000, containerWidth)
}

/**
 * Loose columns: about one per 280 units past the first stub, but fewer when
 * there are only a few stubs and height to spare, so a small box spreads down
 * the window instead of lining up along the top.
 */
function scatterCols(width: number, count: number, minHeight: number) {
  const most = Math.max(1, Math.round((width - TICKET_W) / 280) + 1)
  const rowsThatFit = Math.max(
    1,
    Math.floor((minHeight - TICKET_H - PAD * 2) / (TICKET_H * 0.85)) + 1,
  )
  return clamp(Math.ceil(count / rowsThatFit), 1, most)
}

/**
 * Tossed in: a jittered grid, so stubs overlap like a pile but none is lost
 * under the others, with the cells dealt out in shuffled order and the oldest
 * show at the bottom. `salt` gives a fresh toss for Shuffle. The pile spreads
 * down to fill `minHeight`, so it reaches the bottom of the window.
 */
export function scatter(tickets: Ticket[], width: number, salt = "", minHeight = 0): Layout {
  const cols = scatterCols(width, tickets.length, minHeight)
  const rows = Math.ceil(tickets.length / cols)
  // Rows stretch to fill the window's height (never closer than ROW_STEP). The
  // column count above already keeps them from spreading so far they stop
  // overlapping by much.
  const room = minHeight - TICKET_H - PAD * 2
  const step = rows > 1 ? Math.max(ROW_STEP, room / (rows - 1)) : ROW_STEP
  // A single row sits in the middle of the space rather than along the top
  const top = rows === 1 ? PAD + Math.max(0, room) / 2 : PAD
  const height = Math.max(minHeight, Math.max(rows - 1, 0) * step + TICKET_H + PAD * 2)
  const rand = seededRandom(`box:${salt}:${tickets.length}:${cols}`)
  const cells = tickets.map((_, i) => i)
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[cells[i], cells[j]] = [cells[j], cells[i]]
  }
  const span = width - TICKET_W - EDGE * 2
  const placements = tickets.map((t, i) => {
    const r = seededRandom(`${t.id}:${salt}`)
    const cell = cells[i]
    const col = cell % cols
    const row = Math.floor(cell / cols)
    // Columns sit at most COL_STEP apart, centred, so a few don't drift to the far edges
    const used = Math.min(span, (cols - 1) * COL_STEP)
    const baseX = (span - used) / 2 + (cols === 1 ? 0 : (col * used) / (cols - 1))
    return {
      x: EDGE + clamp(baseX + (r() - 0.5) * 80, 0, span),
      y: clamp(top + row * step + (r() - 0.5) * 50, 0, height - TICKET_H),
      r: (r() - 0.5) * 20,
      z: i + 1,
    }
  })
  return { placements, height }
}

/** Squared away: in date order, straight, side by side where they fit. */
export function tidy(tickets: Ticket[], width: number, minHeight = 0): Layout {
  const cols = Math.max(1, Math.floor((width - EDGE * 2 + TIDY_GAP) / (TICKET_W + TIDY_GAP)))
  const rows = Math.ceil(tickets.length / cols)
  const used = cols * TICKET_W + (cols - 1) * TIDY_GAP
  const left = (width - used) / 2
  const placements = tickets.map((_, i) => ({
    x: left + (i % cols) * (TICKET_W + TIDY_GAP),
    y: PAD + Math.floor(i / cols) * (TICKET_H + TIDY_GAP),
    r: 0,
    z: i + 1,
  }))
  return {
    placements,
    height: Math.max(minHeight, rows * (TICKET_H + TIDY_GAP) - TIDY_GAP + PAD * 2),
  }
}

export function clamp(n: number, min: number, max: number) {
  return Math.min(Math.max(n, min), max)
}
