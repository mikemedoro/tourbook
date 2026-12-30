import type { Metadata } from "next"
import Link from "next/link"

import { Logo } from "@/components/brand/logo"
import { HeaderSearch } from "@/components/layout/header-search"
import { PageHeader } from "@/components/layout/page-header"
import { TicketStub } from "@/components/shoebox/ticket-stub"
import { OnThisDay } from "@/components/shows/on-this-day"
import {
  OverallScore,
  RatingAspects,
  RatingBars,
  RatingStrip,
} from "@/components/shows/rating-bars"
import { SetlistProgramme } from "@/components/shows/setlist-programme"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { FormActions } from "@/components/ui/form-actions"
import { FieldCell, FieldGroup } from "@/components/ui/form-section"
import { Frame, FrameBar, FrameFacts, Serial } from "@/components/ui/frame"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ListHead } from "@/components/ui/list-head"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { UserRow } from "@/components/users/user-row"
import { toTicket } from "@/lib/ticket"
import { cn, getInitials, userAvatarColor } from "@/lib/utils"
import type { SetlistSong } from "@/types/database"

import {
  HighlighterDemo,
  OverlayDemos,
  RatingInputDemo,
  SelectDemo,
  SortDemo,
  SwitchDemo,
  TabsDemo,
  ViewToggleDemo,
} from "./demos"
import { ContrastValue, TokenValue } from "./token-readout"

export const metadata: Metadata = {
  title: "Style guide",
  robots: { index: false },
}

/* ---------------------------------------------------------------------------
 * Page scaffolding. Sections are numbered and ruled like the archive's year
 * headings, so the guide is set in the system it documents.
 * ------------------------------------------------------------------------- */

const SECTIONS = [
  ["color", "Color"],
  ["type", "Type"],
  ["structure", "Structure"],
  ["elements", "HTML elements"],
  ["buttons", "Buttons"],
  ["forms", "Forms"],
  ["navigation", "Navigation"],
  ["records", "Records"],
  ["feedback", "Feedback"],
  ["writing", "Writing"],
  ["audit", "Open issues"],
] as const

function Section({
  id,
  lede,
  children,
}: {
  id: (typeof SECTIONS)[number][0]
  lede?: React.ReactNode
  children: React.ReactNode
}) {
  const i = SECTIONS.findIndex(([s]) => s === id)
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24">
      <div className="flex items-baseline gap-4 border-b-3 border-foreground pb-3">
        <span className="font-mono text-meta text-label tabular-nums">
          {String(i + 1).padStart(2, "0")}
        </span>
        <h2 id={`${id}-heading`} className="type-title text-3xl sm:text-4xl">
          {SECTIONS[i][1]}
        </h2>
      </div>
      {lede && <p className="mt-4 max-w-2xl text-muted-foreground">{lede}</p>}
      <div className="mt-8 flex flex-col gap-10">{children}</div>
    </section>
  )
}

/** A labelled specimen: what it is on the left, the real thing on the right. */
function Spec({
  label,
  note,
  children,
  className,
}: {
  label: string
  note?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className="grid gap-3 border-t border-rule pt-4 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-8">
      <div className="flex flex-col gap-1.5">
        <h3 className="type-label text-foreground">{label}</h3>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <div className={cn("min-w-0", className)}>{children}</div>
    </div>
  )
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="font-mono text-[0.875em] text-foreground">{children}</code>
}

/* ---------------------------------------------------------------------------
 * Colour
 * ------------------------------------------------------------------------- */

function Swatch({ name, note }: { name: string; note: string }) {
  return (
    <div className="flex flex-col bg-card">
      <div className="h-14 border-b" style={{ background: `var(--${name})` }} />
      <div className="flex flex-col gap-1 px-3 py-2.5">
        <code className="font-mono text-meta-sm text-foreground">--{name}</code>
        <TokenValue name={`--${name}`} />
        <p className="text-sm leading-snug text-muted-foreground">{note}</p>
      </div>
    </div>
  )
}

const SURFACES = [
  ["band", "One step down: the landing page's closing band."],
  ["background", "The page."],
  ["card", "Framed sheets, one step up."],
  ["popover", "Menus and dialogs, one more step."],
  ["muted", "Hover and highlighted rows."],
  ["accent", "Menu focus, skeletons."],
  ["secondary", "Toggled-on buttons."],
] as const

const INKS = [
  ["foreground", "Body text, headliners, active rules."],
  ["muted-foreground", "Secondary text, form labels."],
  ["label", "Mono caps labels on facts."],
  ["signal", "The one accent. Marks, Log show, focus."],
  ["destructive", "Delete and errors only."],
  ["input", "Control edges, hollow rating segments."],
  ["rule", "Firm hairlines: control outlines, inner rules."],
  ["border", "Soft hairlines between cells."],
] as const

const PAIRS: { fg: string; bg: string; use: string; min: number | null }[] = [
  { fg: "foreground", bg: "background", use: "Body text", min: 4.5 },
  { fg: "foreground", bg: "card", use: "Text in a sheet", min: 4.5 },
  { fg: "muted-foreground", bg: "background", use: "Secondary text", min: 4.5 },
  { fg: "muted-foreground", bg: "popover", use: "Secondary text in a dialog", min: 4.5 },
  { fg: "label", bg: "background", use: "Labels on the page", min: 4.5 },
  { fg: "label", bg: "card", use: "Labels in a sheet", min: 4.5 },
  { fg: "muted-foreground", bg: "band", use: "Copy in the closing band", min: 4.5 },
  { fg: "label", bg: "band", use: "Labels in the closing band", min: 4.5 },
  { fg: "signal", bg: "background", use: "Signal text and marks", min: 4.5 },
  { fg: "signal", bg: "card", use: "Signal in a sheet", min: 4.5 },
  { fg: "primary-foreground", bg: "signal", use: "Ink on the Log show button", min: 4.5 },
  { fg: "primary-foreground", bg: "primary", use: "Ink on a default button", min: 4.5 },
  { fg: "destructive", bg: "background", use: "Error messages", min: 4.5 },
  { fg: "input", bg: "background", use: "Field edges", min: 3 },
  { fg: "input", bg: "card", use: "Field edges in a sheet", min: 3 },
  { fg: "rule", bg: "background", use: "Firm hairline", min: null },
  { fg: "border", bg: "background", use: "Soft hairline", min: null },
]

/* ---------------------------------------------------------------------------
 * Sample data for the record components
 * ------------------------------------------------------------------------- */

const SONGS = [
  ["Simulation Swarm", false, false],
  ["Change", false, true],
  ["Time Escaping", false, false],
  ["Not", false, true],
  ["Vampire Empire", true, false],
].map(([song_name, is_encore, is_highlighted], i) => ({
  id: `sg-${i}`,
  show_id: "sg",
  position: i + 1,
  song_name,
  is_encore,
  is_highlighted,
})) as unknown as SetlistSong[]

const ASPECTS = [
  { label: "Sound", value: 4 },
  { label: "Setlist", value: 5 },
  { label: "Venue", value: 3 },
  { label: "Crowd", value: 4 },
]

/** A first show, so the stub carries its milestone stamp. */
const TICKET = toTicket({
  id: "style-guide",
  href: "#records",
  no: 1,
  date: "2026-10-16",
  artist: "Black Country, New Road",
  otherActs: "Jockstrap",
  venue: "Union Transfer",
  cityName: "Philadelphia",
})

export default function StyleGuide() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-16 px-4 py-10 sm:gap-20 sm:px-8 sm:py-16">
      <header className="flex flex-col gap-6">
        <Logo />
        <PageHeader
          title="Style guide"
          description="Day Sheet: tour crew paperwork in a dark room. Components below are imported from the app and every value is read from globals.css in the browser, so they can’t drift from what ships."
        />
        <nav aria-label="Sections" className="border-t border-rule pt-4">
          <ol className="flex flex-wrap gap-x-5 gap-y-2">
            {SECTIONS.map(([id, title], i) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="font-mono text-meta-sm tracking-caps uppercase hover:text-signal"
                >
                  <span className="text-label tabular-nums">{String(i + 1).padStart(2, "0")}</span>{" "}
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </header>

      {/* 01 ------------------------------------------------------------- */}
      <Section
        id="color"
        lede="Dark only. Warm grays, one ink, one gold. The gold goes on what the user picked out or what they can do next, never on decoration."
      >
        <Spec label="Surfaces" note="A ladder: each step up is a layer closer to the reader.">
          <div className="grid grid-cols-2 gap-px border bg-border sm:grid-cols-3">
            {SURFACES.map(([name, note]) => (
              <Swatch key={name} name={name} note={note} />
            ))}
          </div>
        </Spec>
        <Spec
          label="Page texture"
          note="bg-page: the background with a fixed grain tile laid over it. Framed sheets sit on top clean, paper on a worn table."
        >
          <div className="h-20 border bg-page" />
        </Spec>
        <Spec label="Ink and lines">
          <div className="grid grid-cols-2 gap-px border bg-border sm:grid-cols-4">
            {INKS.map(([name, note]) => (
              <Swatch key={name} name={name} note={note} />
            ))}
          </div>
        </Spec>
        <Spec
          label="Contrast"
          note="Measured live from the tokens. Text needs 4.5:1; field edges and marks that carry meaning need 3:1."
        >
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr className="border-b border-rule">
                <th scope="col" className="py-2 pr-4 type-label font-normal">
                  Pairing
                </th>
                <th scope="col" className="py-2 pr-4 type-label font-normal max-sm:hidden">
                  Used for
                </th>
                <th scope="col" className="w-32 py-2 type-label font-normal sm:w-44">
                  Ratio
                </th>
              </tr>
            </thead>
            <tbody>
              {PAIRS.map((p) => (
                <tr key={`${p.fg}/${p.bg}`} className="border-b">
                  <td className="py-2.5 pr-4">
                    <span className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="grid size-7 shrink-0 place-items-center border border-rule font-mono text-meta-sm font-bold"
                        style={{ background: `var(--${p.bg})`, color: `var(--${p.fg})` }}
                      >
                        Aa
                      </span>
                      <span className="font-mono text-meta-sm break-all">
                        {p.fg} <span className="text-label">on</span> {p.bg}
                      </span>
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-sm text-muted-foreground max-sm:hidden">
                    {p.use}
                  </td>
                  <td className="py-2.5">
                    <ContrastValue fg={`--${p.fg}`} bg={`--${p.bg}`} min={p.min} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Spec>
      </Section>

      {/* 02 ------------------------------------------------------------- */}
      <Section
        id="type"
        lede="Three families, five voices. The typeface tells you what kind of information a line is: who played, a fact, or something the user wrote."
      >
        <Spec label="type-headliner" note="Martian Mono, condensed axis, caps. Artist names only.">
          <p className="type-headliner text-5xl sm:text-6xl">Black Country, New Road</p>
          <p className="mt-3 font-mono text-meta text-label">
            Show page 5xl / 6xl / 8xl · landing hero 5xl / 7xl / 8xl / 7xl · landing closing 5xl /
            7xl / 8xl · feed 4xl / 5xl · feed card and sign-in 4xl · edit show 3xl / 4xl · profile
            3xl / 5xl · profile row and On this day xl
          </p>
        </Spec>
        <Spec label="type-title" note="The same cut, smaller and lighter. Page and section titles.">
          <p className="type-title text-4xl">Your profile</p>
          <p className="mt-3 font-mono text-meta text-label">
            Page 3xl / 4xl · profile year 4xl · verdict and empty state 2xl · dialog xl
          </p>
        </Spec>
        <Spec label="type-spec" note="Mono at 13px, mixed case. Dates, counts, places.">
          <p className="type-spec">Fri, Oct 16, 2026 · Brooklyn Steel · 16 songs · 3 highlights</p>
        </Spec>
        <Spec
          label="type-label"
          note="Mono caps at 12px in the label gray. A word or two, never a sentence."
        >
          <p className="type-label">Venue</p>
        </Spec>
        <Spec
          label="type-memory"
          note="Instrument Serif at 2xl. Only for words the user wrote: notes and captions. The show page steps notes up to 3xl past phone width."
        >
          <p className="max-w-xl type-memory">
            The room went silent before the last song and stayed that way for a full minute.
          </p>
        </Spec>
        <Spec label="Body" note="Instrument Sans, sentence case. Everything else.">
          <p className="max-w-xl">
            Log the shows you go to, keep the setlist, and see who else was in the room.
          </p>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Secondary copy is text-sm in muted-foreground.
          </p>
        </Spec>
        <Spec
          label="Scale"
          note="The only sizes in the app: Tailwind’s steps plus two mono steps. No one-off rem or px sizes; the one relative size is the “/5” on an overall score, at 0.45em of its numeral."
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-rule">
                <th scope="col" className="w-28 py-2 type-label font-normal">
                  Token
                </th>
                <th scope="col" className="w-16 py-2 type-label font-normal">
                  Size
                </th>
                <th scope="col" className="py-2 type-label font-normal">
                  Used for
                </th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  [
                    "text-8xl",
                    "96",
                    "Show page and landing closing headliners, wide screens; landing hero, single column",
                  ],
                  [
                    "text-7xl",
                    "72",
                    "Landing headliners, tablet; landing hero beside the sample show",
                  ],
                  ["text-6xl", "60", "Show page headliner, tablet"],
                  [
                    "text-5xl",
                    "48",
                    "Show page and landing headliners on phones; feed headliner; profile name; overall score",
                  ],
                  [
                    "text-4xl",
                    "36",
                    "Feed headliner on phones; feed cards; page titles; profile years",
                  ],
                  [
                    "text-3xl",
                    "30",
                    "Page titles on phones; profile name on phones; overall in the ratings strip; figures; show notes; the landing shoebox lead",
                  ],
                  [
                    "text-2xl",
                    "24",
                    "Notes (type-memory) and the notes field; empty state and verdict titles; figures on phones; landing intro past phone width",
                  ],
                  [
                    "text-xl",
                    "20",
                    "Profile row and On this day headliners; dialog titles; support acts past phone width",
                  ],
                  ["text-lg", "18", "“with …” support acts; landing copy; the bio field"],
                  ["text-base", "16", "Body; setlist songs; fact values"],
                  ["text-sm", "14", "Secondary copy, hints, errors"],
                  ["text-meta", "13", "Mono facts: dates, counts (type-spec)"],
                  ["text-meta-sm", "12", "Mono labels and buttons (type-label). The floor."],
                ] as const
              ).map(([token, px, use]) => (
                <tr key={token} className="border-b">
                  <td className="py-2.5 pr-4 font-mono text-meta">{token}</td>
                  <td className="py-2.5 pr-4 font-mono text-meta text-label tabular-nums">{px}</td>
                  <td className="py-2.5 text-sm text-muted-foreground">{use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Spec>
        <Spec
          label="Mono floor"
          note="Mono runs small optically, so nothing in mono goes under 12px."
        >
          <div className="flex flex-wrap items-baseline gap-x-8 gap-y-3">
            <span className="font-mono text-meta">text-meta · 13px</span>
            <span className="font-mono text-meta-sm">text-meta-sm · 12px</span>
          </div>
        </Spec>
      </Section>

      {/* 03 ------------------------------------------------------------- */}
      <Section
        id="structure"
        lede="Corners are square. Structure comes from hairlines, heavy rules and the corner marks on a frame, not from shadows or fills."
      >
        <Spec label="Rules" note="Three weights, three jobs.">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <span className="h-px flex-1 bg-border" />
              <code className="w-60 font-mono text-meta-sm text-muted-foreground">
                border · between cells
              </code>
            </div>
            <div className="flex items-center gap-4">
              <span className="h-px flex-1 bg-rule" />
              <code className="w-60 font-mono text-meta-sm text-muted-foreground">
                rule · controls, inner rules
              </code>
            </div>
            <div className="flex items-center gap-4">
              <span className="h-0.75 flex-1 bg-foreground" />
              <code className="w-60 font-mono text-meta-sm text-muted-foreground">
                3px ink · heads a list
              </code>
            </div>
          </div>
        </Spec>
        <Spec
          label="Frame"
          note="A hairline box with corner marks, one step up from the page. For a record (a show, a verdict, a profile), the forms that make or edit one, the landing page’s sample show and the sign-in sheet."
        >
          <Frame as="div">
            <FrameBar>
              <span className="font-mono text-meta-sm uppercase">FrameBar</span>
              <span className="type-label">Header strip</span>
            </FrameBar>
            <div className="px-4 py-6 sm:px-6">
              <p className="text-sm text-muted-foreground">
                Inside padding is always <Code>px-4 sm:px-6</Code>, so the edges of every block in a
                frame line up.
              </p>
            </div>
            <FrameFacts
              className="sm:grid-cols-3"
              facts={[
                { label: "Fact", value: "Labeled cell" },
                { label: "Ruled by", value: "1px gaps", mono: true },
                { label: "Phones", value: "Two columns" },
              ]}
            />
          </Frame>
        </Spec>
        <Spec label="Spacing" note="4px base. These are the gaps the main pages use.">
          <dl className="grid grid-cols-2 gap-px border bg-border sm:grid-cols-4">
            {[
              ["Frame inset", "16 / 24px"],
              ["Between feed entries", "56 / 80px"],
              ["Between profile years", "40 / 56px"],
              ["Page gutter", "16 / 24px"],
            ].map(([k, v]) => (
              <div key={k} className="bg-card px-4 py-3">
                <dt className="type-label">{k}</dt>
                <dd className="mt-1.5 font-mono text-meta">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 font-mono text-meta-sm text-label">Phone / desktop</p>
        </Spec>
        <Spec
          label="Tokens, not one-offs"
          note="Letter-spacing and repeated grids have names. A bracketed value in a class is a smell: reach for a token first."
        >
          <dl className="grid grid-cols-1 gap-px border bg-border sm:grid-cols-2">
            {[
              ["tracking-caps", "0.06em · buttons, chips, nav, tabs"],
              ["tracking-label", "0.08em · 12px mono labels (type-label)"],
              ["tracking-tight", "Tailwind’s -0.025em · sans headings"],
              ["border-3", "The heavy rule that heads a list"],
              ["grid-cols-setlist", "Number, song, tag: setlists and the highlighter"],
              ["grid-cols-facts-3", "Venue, city, setlist on a feed entry"],
              ["ink-link", "A link in running text: ink, signal underline"],
              [
                "field-cell",
                "Fill-in lines. Unlayered CSS in globals.css on purpose, so it beats the controls’ own classes",
              ],
            ].map(([k, v]) => (
              <div key={k} className="bg-card px-4 py-3">
                <dt className="font-mono text-meta">{k}</dt>
                <dd className="mt-1 text-sm text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        </Spec>
        <Spec
          label="Brand"
          note="The full logo in every header; the ticket mark alone is the favicon, the app icon and the landing page’s closing mark. Masters in public/brand, including white and black one-color versions."
        >
          <div className="flex items-center gap-8">
            <Logo size="lg" />
            {/* eslint-disable-next-line @next/next/no-img-element -- a static SVG master, shown as-is */}
            <img src="/brand/tourbook-app-icon.svg" alt="App icon" className="size-12" />
          </div>
        </Spec>
      </Section>

      {/* 04 ------------------------------------------------------------- */}
      <Section
        id="elements"
        lede="How plain elements are set when they appear in running copy: an about page, settings help, an error."
      >
        <Spec
          label="Headings"
          note="Titles use type-title; h1–h6 without a class fall back to Instrument Sans."
        >
          <div className="flex flex-col gap-3">
            <h1 className="type-title text-4xl">Heading one</h1>
            <h2 className="type-title text-2xl">Heading two</h2>
            <h3 className="type-label text-foreground">Heading three</h3>
            <h4 className="text-base font-semibold">Unstyled h4 in Instrument Sans</h4>
          </div>
        </Spec>
        <Spec label="Paragraph and inline">
          <p className="max-w-xl">
            A paragraph with <strong className="font-semibold">strong text</strong>,{" "}
            <em>emphasis</em>, an{" "}
            <a href="#elements" className="ink-link">
              inline link
            </a>
            , some <Code>inline code</Code> and a key:{" "}
            <kbd className="border border-rule bg-muted px-1.5 py-0.5 font-mono text-meta-sm">
              Esc
            </kbd>
            .
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            <small>Small print is text-sm in muted-foreground, not a smaller size.</small>
          </p>
        </Spec>
        <Spec label="Lists">
          <div className="grid gap-6 sm:grid-cols-2">
            <ul className="flex flex-col gap-1.5">
              {["Setlist from setlist.fm", "Ratings out of 5", "A photo from the night"].map(
                (t) => (
                  <li key={t} className="flex gap-3">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 bg-signal" />
                    {t}
                  </li>
                ),
              )}
            </ul>
            <ol className="flex flex-col gap-1.5">
              {["Pick the artist", "Choose the night", "Mark highlights"].map((t, i) => (
                <li key={t} className="flex gap-3">
                  <span className="w-6 shrink-0 font-mono text-meta text-signal tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {t}
                </li>
              ))}
            </ol>
          </div>
        </Spec>
        <Spec label="Quote" note="Quoting the user’s own note: serif, with a signal rule.">
          <blockquote className="max-w-xl border-l-2 border-signal pl-4 type-memory">
            Best sound I’ve heard in that room.
          </blockquote>
        </Spec>
        <Spec
          label="Table"
          note="Mono caps heads over a 3px rule, hairlines between rows, numbers right-aligned."
        >
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b-3 border-foreground">
                <th scope="col" className="pb-2 type-label font-normal">
                  Venue
                </th>
                <th scope="col" className="pb-2 type-label font-normal">
                  City
                </th>
                <th scope="col" className="pb-2 text-right type-label font-normal">
                  Shows
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Brooklyn Steel", "Brooklyn, NY", 9],
                ["Union Transfer", "Philadelphia, PA", 6],
                ["The Fillmore", "San Francisco, CA", 2],
              ].map(([v, c, n]) => (
                <tr key={v as string} className="border-b">
                  <td className="py-2.5 pr-4 font-semibold">{v}</td>
                  <td className="py-2.5 pr-4 text-muted-foreground">{c}</td>
                  <td className="py-2.5 text-right font-mono text-meta tabular-nums">{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Spec>
        <Spec label="Separator">
          <Separator />
        </Spec>
      </Section>

      {/* 05 ------------------------------------------------------------- */}
      <Section
        id="buttons"
        lede="Square, mono caps. Pick by what the button means: one commit per view, and gold only for logging a show or getting in."
      >
        {(
          [
            [
              "signal",
              "Log show (the navbar and the form’s submit) and the ways in: sign-up invitations, Log in, Sign up and picking a username.",
              "Log show",
            ],
            ["default", "The one commit action in a view.", "Save changes"],
            ["outline", "The alternative beside a commit, or a quiet action.", "Cancel"],
            ["secondary", "A toggled-on state, not an action.", "Following"],
            ["ghost", "Chrome: icon buttons, row affordances.", "Filter"],
            [
              "destructive",
              "A delete trigger. Quiet, so it isn’t hit on the way to Save.",
              "Delete",
            ],
            ["destructive-solid", "The confirm inside a delete dialog.", "Delete show"],
            ["link", "Inline navigation in running copy.", "View setlist"],
          ] as const
        ).map(([variant, use, text]) => (
          <Spec key={variant} label={variant} note={use}>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant={variant}>{text}</Button>
              {variant !== "link" && (
                <Button variant={variant} disabled>
                  {text}
                </Button>
              )}
            </div>
          </Spec>
        ))}
        <Spec
          label="Sizes"
          note="lg on the landing page and the sign-in, sign-up and username forms; sm for actions in a row or toolbar. xs isn’t used yet."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg">Large · 44</Button>
            <Button>Default · 36</Button>
            <Button size="sm">Small · 32</Button>
            <Button size="xs">XS · 24</Button>
          </div>
        </Spec>
        <Spec label="As a link" note="Navigation styled as a button uses buttonVariants on a Link.">
          <Link href="#buttons" className={buttonVariants({ variant: "outline" })}>
            Edit show
          </Link>
        </Spec>
      </Section>

      {/* 06 ------------------------------------------------------------- */}
      <Section
        id="forms"
        lede="Fields are fill-in lines: a mono caps label over a bare rule, like a paper form. The rule firms up on hover, turns signal on focus and red on an error. Search boxes outside a form keep a square hairline box."
      >
        <Spec
          label="Text field"
          note="Default, filled, error and disabled. Lay fields out with FieldGroup; each is a FieldCell."
        >
          <FieldGroup className="sm:grid-cols-2">
            <FieldCell>
              <Label htmlFor="sg-venue">Venue</Label>
              <Input id="sg-venue" placeholder="e.g. Brooklyn Steel" />
            </FieldCell>
            <FieldCell>
              <Label htmlFor="sg-city">City</Label>
              <Input id="sg-city" defaultValue="Philadelphia" />
            </FieldCell>
            <FieldCell id="sg-user" error="Letters, numbers and underscores only.">
              <Label htmlFor="sg-user">Username</Label>
              <Input id="sg-user" defaultValue="sam k" />
            </FieldCell>
            <FieldCell id="sg-email" hint="Can’t be changed here.">
              <Label htmlFor="sg-email">Email</Label>
              <Input
                id="sg-email"
                defaultValue="you@example.com"

                disabled
              />
            </FieldCell>
          </FieldGroup>
        </Spec>
        <Spec label="Date">
          <FieldCell className="sm:w-64">
            <Label htmlFor="sg-date">Date</Label>
            <Input id="sg-date" type="date" defaultValue="2026-10-16" />
          </FieldCell>
        </Spec>
        <Spec label="Textarea" note="With a counter, set as a label so it lines up.">
          <FieldCell>
            <div className="flex items-baseline justify-between">
              <Label htmlFor="sg-notes">Notes</Label>
              <span className="font-mono text-meta-sm text-label tabular-nums">48/2000</span>
            </div>
            <Textarea id="sg-notes" rows={3} defaultValue="Best sound I’ve heard in that room." />
          </FieldCell>
        </Spec>
        <Spec label="Select">
          <SelectDemo />
        </Spec>
        <Spec label="Switch" note="On is gold: it’s a setting the user turned on.">
          <SwitchDemo />
        </Spec>
        <Spec
          label="Form actions"
          note="Commit and cancel on the left; delete pushed right, off the path to Save."
        >
          <FormActions destructive={<Button variant="destructive">Delete</Button>}>
            <Button>Save changes</Button>
            <Button variant="outline">Cancel</Button>
          </FormActions>
        </Spec>
        <Spec
          label="Rating input"
          note="Five segments, the shape ratings are shown in. Tap the current score to clear it; arrow keys work too."
        >
          <RatingInputDemo />
        </Spec>
        <Spec label="Highlighter" note="The setlist as the show page draws it, every row a toggle.">
          <HighlighterDemo />
        </Spec>
      </Section>

      {/* 07 ------------------------------------------------------------- */}
      <Section
        id="navigation"
        lede="Every “where am I” marker is the same: mono caps, with a 2px signal rule under the active item."
      >
        <Spec label="Tabs">
          <TabsDemo />
        </Spec>
        <Spec
          label="Header search"
          note="Type a name: people jump to their profile, the last row opens Find. “/” focuses it."
        >
          <HeaderSearch />
        </Spec>
        <Spec
          label="Sort switch"
          note="The profile’s sort. Same marker as tabs, without the full-width rule."
        >
          <SortDemo />
        </Spec>
        <Spec
          label="Toggle"
          note="ViewToggle: two or more views of the same list, the feed’s Following / Everyone and the profile’s views. Separate square buttons; the active one is filled with ink. Links when the view is in the URL, buttons when it isn’t."
        >
          <ViewToggleDemo />
        </Spec>
        <Spec
          label="Chips"
          note="Square mono chips for status. Never pills. The app draws its Private chip inline with the outline look; Badge is here for the next one."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Serial n={19} total={42} />
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="outline">Private</Badge>
            <Badge variant="destructive">Failed</Badge>
          </div>
        </Spec>
        <Spec label="Avatars" note="Square, initials in mono, color from the username.">
          <div className="flex items-end gap-4">
            {[
              ["size-6", "mike"],
              ["size-9", "dana"],
              ["size-14", "rosa"],
            ].map(([size, u]) => (
              <Avatar key={size} className={size}>
                <AvatarFallback style={userAvatarColor(u)}>{getInitials(null, u)}</AvatarFallback>
              </Avatar>
            ))}
          </div>
        </Spec>
      </Section>

      {/* 08 ------------------------------------------------------------- */}
      <Section
        id="records"
        lede="The parts a show is built from. The feed, the show page and the profile all use these, so a fact always looks the same wherever it appears."
      >
        <Spec
          label="Sheet header"
          note="FrameBar, headliner, FrameFacts: the top of a feed entry and a show page."
        >
          <Frame as="div">
            <FrameBar>
              <span className="flex items-center gap-2">
                <Serial n={19} total={42} />
                <span className="border border-rule px-1.5 py-px font-mono text-meta-sm tracking-caps uppercase">
                  Private
                </span>
              </span>
              <span className="type-label">Logged 2 days ago</span>
            </FrameBar>
            <div className="px-4 pt-6 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
              <p className="type-headliner text-4xl sm:text-5xl">Black Country, New Road</p>
              <p className="mt-2 text-lg text-muted-foreground">with Jockstrap</p>
            </div>
            <FrameFacts
              className="sm:grid-cols-facts-3"
              facts={[
                { label: "Venue", value: "Union Transfer", wide: true },
                { label: "City", value: "Philadelphia, PA" },
                { label: "Setlist", value: "16 songs · 3 highlights", mono: true },
              ]}
            />
            <RatingStrip overall={4} aspects={ASPECTS} />
          </Frame>
        </Spec>
        <Spec
          label="Ratings"
          note="Whole numbers, so five segments: never a bar that implies decimals. Every number says “/5” or is labeled."
        >
          <div className="flex flex-col gap-6">
            <div className="flex items-end gap-10">
              <OverallScore value={4} className="text-5xl" />
              <div className="w-40">
                <RatingBars value={3} />
              </div>
            </div>
            <RatingAspects aspects={ASPECTS} />
          </div>
        </Spec>
        <Spec
          label="Setlist"
          note="Highlights in semibold with a gold number and a filled heart; the encore after a dashed rule."
        >
          <SetlistProgramme songs={SONGS} />
        </Spec>
        <Spec
          label="Ticket stub"
          note="Every show printed as a stub for the shoebox and the show page. Paper, tear and tilt are seeded from the show, so a stub always looks the same. Milestones (first, 10th, 25th, every 50th) get a red stamp, shown only to the owner."
        >
          <TicketStub ticket={TICKET} />
        </Spec>
        <Spec
          label="On this day"
          note="Tops the feed when the viewer has shows from today’s date in earlier years. A popover-colored note with a signal edge, so it can’t pass for a feed entry."
        >
          <OnThisDay
            today="2026-12-08"
            shows={[
              {
                href: "#records",
                date: "2023-12-08",
                artist: "Black Country, New Road",
                venue: "Union Transfer",
                city: "Philadelphia, PA",
              },
              {
                href: "#records-2",
                date: "2019-12-08",
                artist: "Jockstrap",
                venue: "Brooklyn Steel",
                city: "Brooklyn, NY",
              },
            ]}
          />
        </Spec>
        <Spec
          label="List head"
          note="Starts every list: setlist, Also there, On this day, Logged lately, search results, notifications."
        >
          <ListHead title="Setlist" aside="Via setlist.fm · 2 highlights" />
        </Spec>
        <Spec label="Section label" note="Heads a block inside a sheet: Notes, Highlights.">
          <h4 className="flex items-center gap-2 type-label">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Highlights
          </h4>
        </Spec>
        <Spec label="People" note="UserRow: bio in sans, timestamps in mono.">
          <div className="divide-y border-y">
            <UserRow
              username="dana"
              displayName="Dana Reyes"
              secondary="Philadelphia. Mostly post-rock."
              action={<Button size="sm">Follow</Button>}
            />
            <UserRow
              username="rosa"
              displayName="Rosa Lind"
              primary={
                <>
                  <span className="font-semibold">Rosa Lind</span>{" "}
                  <span className="font-normal text-muted-foreground">started following you</span>
                </>
              }
              meta="2 days ago"
              unread
              action={
                <Button size="sm" variant="secondary">
                  Following
                </Button>
              }
            />
          </div>
        </Spec>
      </Section>

      {/* 09 ------------------------------------------------------------- */}
      <Section id="feedback" lede="Loading, empty, confirm and done.">
        <Spec label="Overlays and toasts" note="Open each to check it.">
          <OverlayDemos />
        </Spec>
        <Spec label="Empty state">
          <div className="border border-dashed border-rule">
            <EmptyState
              title="No shows yet"
              description="Log the last show you went to and it starts your Tourbook."
              action={<Button variant="signal">Log show</Button>}
            />
          </div>
        </Spec>
        <Spec label="Loading" note="Flat blocks that pulse, shaped like what’s coming.">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <div className="grid grid-cols-3 gap-px border bg-border">
              {[0, 1, 2].map((i) => (
                <div key={i} className="bg-card px-4 py-3">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="mt-2 h-4 w-20" />
                </div>
              ))}
            </div>
          </div>
        </Spec>
      </Section>

      {/* 10 ------------------------------------------------------------- */}
      <Section id="writing">
        {[
          [
            "Voice",
            "A friend at the merch table who keeps every ticket stub. Casual, warm, a little dry. Talk like a fan: the night, the bill, the set, the encore. Never “experience”, “attended” or “content”.",
          ],
          [
            "Plain words",
            "Contractions always (“didn’t”, not “did not”). Say what happened and what to do next, the way a person would: “This didn’t load”, never “Failed to fetch”.",
          ],
          [
            "Fun, not jokes",
            "One light touch where it lands (an empty feed, signing out, a 404) and none in forms or errors that block someone. Never at the user’s expense.",
          ],
          [
            "American English",
            "Color, gray, labeled. Serial comma (“venue, city, or artist”). Dates read “Fri, Oct 16, 2026”; times read “7PM”. Curly quotes and apostrophes.",
          ],
          [
            "Caps",
            "Only artist names, titles, labels and buttons. Sentences, notes and descriptions stay in sentence case.",
          ],
          [
            "Numbers",
            "Every number says what it is: “4/5”, “16 songs”, “Show 19 of 42”. No bare figures.",
          ],
          [
            "Highlights",
            "The songs a user picked out are highlights, everywhere. They’re listed only on the show page; the feed just counts them.",
          ],
          ["Separators", "A middle dot (·) between facts. No em or en dashes in the interface."],
          [
            "Toasts",
            "Sentence case, ending in a period. No exclamation points; a short aside does the job (“Show logged. One more for the collection.”).",
          ],
          ["Empty states", "A short title, then one sentence that names the next step."],
        ].map(([k, v]) => (
          <Spec key={k} label={k}>
            <p className="max-w-xl">{v}</p>
          </Spec>
        ))}
      </Section>

      {/* 11 ------------------------------------------------------------- */}
      <Section id="audit" lede="Where the app doesn’t match this page yet.">
        <Spec label="Unrated dash">
          <p className="max-w-xl">
            The profile’s show list marks an unrated show with an em dash, against the rule of no em
            or en dashes in the interface.
          </p>
        </Spec>
      </Section>
    </div>
  )
}
