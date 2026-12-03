import type { ArchiveEntry } from "@/lib/archive"
import { parseShowDate } from "@/lib/format"

/**
 * Ticket stubs for the shoebox: everything about a stub that's made up rather
 * than logged (its paper colour, barcode, where it landed in the box) comes
 * from a random generator seeded with the show's id, so a stub looks the same
 * every time it's drawn, on the server and in the browser.
 */

export type Ticket = {
  id: string
  href: string
  /** Lifetime show number: No. 001 is the first show. */
  no: number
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
  /** One SVG path of bars, stacked down a 1×100 box: the stub's barcode reads sideways. */
  barcode: string
  /** The number printed under the barcode. */
  serial: string
}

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

/** Bars 1–3 thick with gaps of 1–2, packed into a single path. */
function barcodePath(rand: () => number) {
  let y = 0
  let d = ""
  while (y < 96) {
    const h = 1 + Math.floor(rand() * 3)
    d += `M0 ${y}h1v${h}h-1z`
    y += h + 1 + Math.floor(rand() * 2)
  }
  return d
}

export function toTicket(entry: ArchiveEntry): Ticket {
  const rand = seededRandom(entry.id)
  const date = parseShowDate(entry.date)
  const serial = Array.from({ length: 12 }, () => Math.floor(rand() * 10)).join("")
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
    barcode: barcodePath(rand),
    serial: `${serial.slice(0, 2)} ${serial.slice(2, 8)} ${serial.slice(8)}`,
  }
}
