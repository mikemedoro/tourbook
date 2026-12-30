import { TicketStub } from "@/components/shoebox/ticket-stub"
import { PAPERS, toTicket, type TicketSource } from "@/lib/ticket"

/*
 * A pile of made-up stubs across the landing page, showing off the shoebox.
 * Invented bands and venues, like the hero's sample show. Each stub is set
 * down by hand rather than by the shoebox's scatter, spread across the
 * strip's width: left is a share of the width, so on narrow screens the
 * stubs bunch into a tighter pile.
 */

type Stub = Omit<TicketSource, "id" | "href"> & {
  /** Index into PAPERS, picked so neighbours never share a colour */
  paper: number
  /** Where it landed: left as a share of the strip's width, top in px, turn in degrees */
  left: number
  top: number
  turn: number
}

const STUBS: Stub[] = [
  {
    no: 1,
    artist: "Basement Saints",
    otherActs: "Torch Club",
    venue: "The Underpass",
    cityName: "Columbus",
    date: "2004-03-12",
    paper: 0,
    left: -1,
    top: 70,
    turn: -5,
  },
  {
    no: 12,
    artist: "Cold Coast Radio",
    otherActs: "Static Hymns",
    venue: "Orpheum Hall",
    cityName: "Tampa",
    date: "2008-09-06",
    paper: 2,
    left: 13,
    top: 190,
    turn: 4,
  },
  {
    no: 31,
    artist: "Low Tide Choir",
    otherActs: "Fern & Ash",
    venue: "The Brass Room",
    cityName: "Portland",
    date: "2022-10-14",
    paper: 5,
    left: 26,
    top: 40,
    turn: -3,
  },
  {
    no: 52,
    artist: "Marigold Static",
    otherActs: "The Quiet Year",
    venue: "Union Hall",
    cityName: "Brooklyn",
    date: "2024-05-17",
    paper: 4,
    left: 40,
    top: 200,
    turn: 6,
  },
  {
    no: 64,
    artist: "Saint Juniper",
    otherActs: null,
    venue: "Harmony Hall",
    cityName: "Chicago",
    date: "2025-03-08",
    paper: 3,
    left: 53,
    top: 60,
    turn: -7,
  },
  {
    no: 77,
    artist: "Northbound Ghosts",
    otherActs: "Dead Letter Club",
    venue: "The Lamplight",
    cityName: "Seattle",
    date: "2025-11-21",
    paper: 1,
    left: 66,
    top: 185,
    turn: 3,
  },
  {
    no: 87,
    artist: "Harbor Lights Society",
    otherActs: "Mild Weather",
    venue: "The Foundry",
    cityName: "Denver",
    date: "2026-12-12",
    paper: 0,
    left: 80,
    top: 50,
    turn: -2,
  },
]

const TICKETS = STUBS.map(({ paper, left, top, turn, ...source }) => ({
  ticket: {
    ...toTicket({ ...source, id: `landing-${source.no}`, href: "#" }),
    paper: PAPERS[paper],
  },
  place: { left: `${left}%`, top, rotate: `${turn}deg` },
}))

/** Decorative: the copy beside it says what it shows. */
export function StubStrip() {
  return (
    <div aria-hidden="true" className="relative h-110 overflow-hidden">
      {TICKETS.map(({ ticket, place }) => (
        <div key={ticket.id} className="absolute" style={place}>
          <TicketStub ticket={ticket} />
        </div>
      ))}
    </div>
  )
}
