import { RatingStrip } from "@/components/shows/rating-bars"
import { SetlistProgramme } from "@/components/shows/setlist-programme"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Frame, FrameBar, FrameFacts, Serial } from "@/components/ui/frame"
import { formatShowDateLong } from "@/lib/format"
import { cn, userAvatarColor } from "@/lib/utils"
import type { SetlistSong } from "@/types/database"

/*
 * A made-up show for the landing page hero. Every band, venue, person and
 * note here is invented, so the page never puts a real user's night on the
 * front door. It's drawn with the show page's own components, so the sample
 * can't drift from what a logged show really looks like.
 */

const DATE = "2022-10-14"

/** The first ten songs; the foot line accounts for the rest. */
const SONGS = (
  [
    ["Salt in the Gears", false],
    ["Westbound Static", false],
    ["Dial Tone Summer", true],
    ["Porchlight", false],
    ["Half a Map", false],
    ["The Long Goodbye Light", true],
    ["Glass Harbor", false],
    ["Neon Psalm", true],
    ["Paper Moon Motel", false],
    ["Undertow", false],
  ] as const
).map(([song_name, is_highlighted], i): SetlistSong => ({
  id: `sample-${i}`,
  show_id: "sample",
  position: i + 1,
  song_name,
  is_encore: false,
  is_highlighted,
}))

const ASPECTS = [
  { label: "Sound", value: 4 },
  { label: "Setlist", value: 5 },
  { label: "Venue", value: 4 },
  { label: "Crowd", value: 5 },
]

export function SampleShow({ className }: { className?: string }) {
  return (
    <Frame as="article" aria-label="A sample show" className={cn("flex flex-col", className)}>
      <FrameBar>
        <span className="flex items-center gap-3">
          <Serial n={31} total={87} />
          <time dateTime={DATE} className="font-mono text-meta-sm tracking-caps uppercase">
            {formatShowDateLong(DATE)}
          </time>
        </span>
        <span className="flex items-center gap-2 text-sm">
          <Avatar className="size-6">
            <AvatarFallback style={userAvatarColor("jordanavery")}>JA</AvatarFallback>
          </Avatar>
          <span className="font-semibold">Jordan Avery</span>
        </span>
      </FrameBar>

      <header className="px-4 pt-8 pb-6 sm:px-6">
        <h2 className="type-headliner text-5xl lg:text-6xl">
          <span className="sr-only">Sample show: </span>
          Low Tide Choir
        </h2>
        <p className="mt-3 text-lg text-muted-foreground">with Fern &amp; Ash</p>
      </header>

      <FrameFacts
        className="sm:grid-cols-2"
        facts={[
          { label: "Venue", value: "The Brass Room" },
          { label: "City", value: "Portland, Oregon" },
        ]}
      />

      <div className="grid border-t sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-label="Setlist" className="px-4 pt-4 pb-5 sm:px-6">
          <p className="flex justify-between gap-4 pb-1 type-label">
            <span>Setlist</span>
            <span>26 songs · 4 highlights</span>
          </p>
          <SetlistProgramme songs={SONGS} />
          <p className="pt-3 type-spec text-label">+ 12 more and a four-song encore</p>
        </section>
        <section
          aria-label="Notes"
          className="border-t px-4 pt-5 pb-7 sm:border-t-0 sm:border-l sm:px-6"
        >
          <h3 className="flex items-center gap-2 type-label">
            <span aria-hidden="true" className="size-1.5 bg-signal" />
            Notes
          </h3>
          <p className="mt-3 type-memory sm:text-3xl sm:leading-tight">
            Lost my voice by the third song and didn’t care. First time they’ve played Last Ferry
            Home in years.
          </p>
        </section>
      </div>

      <RatingStrip
        overall={5}
        aspects={ASPECTS}
        // A narrower Overall cell than the show page's, so four aspect labels
        // and their numerals fit beside it in the hero's column
        className="sm:grid-cols-[8rem_repeat(var(--aspects),minmax(0,1fr))]"
      />
    </Frame>
  )
}
