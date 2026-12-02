import Link from "next/link"
import { formatDistanceToNowStrict } from "date-fns"

import { RatingStrip } from "@/components/shows/rating-bars"
import { ShowPhoto } from "@/components/shows/show-photo"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Frame, FrameBar, FrameFacts } from "@/components/ui/frame"
import { cityLabel } from "@/lib/archive"
import { parseShowDate, personName } from "@/lib/format"
import type { Companion } from "@/lib/queries/feed"
import { showHref } from "@/lib/show-url"
import { cn, getInitials, userAvatarColor } from "@/lib/utils"
import type { ShowWithSongs } from "@/types/database"

const NOTE_PREVIEW = 320

interface FeedEntryProps {
  show: ShowWithSongs
  companions?: Companion[]
  viewerId?: string
}

/**
 * One show in the feed, as a framed sheet: the date and who logged it across
 * the top strip, the headliner big, then the facts in ruled cells. Sections
 * only appear when they have something in them, so the entry's height follows
 * what was logged:
 *
 *   photo     full-bleed under the strip, the poster line beneath it
 *   note      the user's own words in serif, given room
 *   verdict   Overall and the aspects as a strip of cells along the foot
 *
 * Highlighted songs live on the show page; here the Setlist fact only counts them.
 */
export function FeedEntry({ show, companions = [], viewerId }: FeedEntryProps) {
  const author = show.profiles
  const href = showHref(show)
  const photo = show.show_photos[0]

  const setlist = [...show.setlist_songs].sort((a, b) => a.position - b.position)
  const highlights = setlist.filter((song) => song.is_highlighted)

  const aspects = [
    { label: "Sound", value: show.sound_rating },
    { label: "Setlist", value: show.setlist_rating },
    { label: "Venue", value: show.venue_rating },
    { label: "Crowd", value: show.crowd_rating },
  ].filter((a): a is { label: string; value: number } => a.value !== null)

  const compact = !photo && !show.notes
  const venue = show.venue_name.trim()
  const city = cityLabel(show)

  const setlistFact =
    setlist.length > 0
      ? [
          `${setlist.length} ${setlist.length === 1 ? "song" : "songs"}`,
          highlights.length > 0 &&
            `${highlights.length} ${highlights.length === 1 ? "highlight" : "highlights"}`,
        ]
          .filter(Boolean)
          .join(" · ")
      : null

  const facts = [
    { label: "Venue", value: venue, wide: true },
    ...(city ? [{ label: "City", value: city, wide: !setlistFact }] : []),
    ...(setlistFact ? [{ label: "Setlist", value: setlistFact, wide: !city }] : []),
  ]

  const date = parseShowDate(show.show_date)
  const shortDate = date
    .toLocaleDateString("en-GB", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
    .replace(/,/g, "")

  const isMine = !!viewerId && show.user_id === viewerId
  const note = show.notes?.trim()
  const noteTruncated = !!note && note.length > NOTE_PREVIEW

  return (
    <Frame as="article" aria-labelledby={`show-${show.id}`}>
      <FrameBar>
        <time dateTime={show.show_date} className="font-mono text-meta-sm tracking-label uppercase">
          {shortDate}
        </time>

        {/* Who, and when they logged it */}
        <p className="flex min-w-0 items-center gap-2.5 text-sm">
          {author && (
            <Link
              href={`/profile/${author.username}`}
              tabIndex={-1}
              aria-hidden="true"
              className="shrink-0"
            >
              <Avatar className="size-6">
                <AvatarFallback className="text-meta-sm" style={userAvatarColor(author.username)}>
                  {getInitials(author.display_name, author.username)}
                </AvatarFallback>
              </Avatar>
            </Link>
          )}
          {author ? (
            <Link
              href={`/profile/${author.username}`}
              className="min-w-0 truncate font-semibold hover:text-signal"
            >
              {isMine ? "You" : personName(author)}
            </Link>
          ) : (
            <span>Someone</span>
          )}
          <span className="shrink-0 type-label">
            <span className="sr-only">logged this </span>
            <time dateTime={show.created_at} suppressHydrationWarning>
              {formatDistanceToNowStrict(new Date(show.created_at), { addSuffix: true })}
            </time>
          </span>
        </p>
      </FrameBar>

      {photo && (
        <div className="border-b">
          <ShowPhoto
            storagePath={photo.storage_path}
            alt={`${show.artist_name} at ${venue}`}
            aspect="wide"
            sizes="(max-width: 640px) 100vw, 880px"
          />
        </div>
      )}

      {/* The poster line */}
      <div className="px-4 pt-6 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
        <h2
          id={`show-${show.id}`}
          className={cn(
            "type-headliner",
            compact ? "text-3xl sm:text-4xl" : "text-4xl sm:text-5xl",
          )}
        >
          <Link
            href={href}
            className="transition-colors hover:text-signal focus-visible:text-signal focus-visible:outline-none"
          >
            {show.artist_name}
          </Link>
        </h2>
        {show.other_acts && (
          <p className="mt-3 line-clamp-2 text-lg text-muted-foreground">with {show.other_acts}</p>
        )}
      </div>

      <FrameFacts
        facts={facts}
        className={cn(
          facts.length === 3 && "sm:grid-cols-facts-3",
          facts.length === 2 && "sm:grid-cols-2",
          facts.length === 1 && "sm:grid-cols-1",
        )}
      />

      {note && (
        <section aria-label="Notes" className="border-t px-4 pt-5 pb-6 sm:px-6 sm:pt-6 sm:pb-8">
          <SectionLabel>Notes</SectionLabel>
          <p className="mt-3 max-w-2xl type-memory whitespace-pre-line">
            {noteTruncated ? `${note.slice(0, NOTE_PREVIEW).trimEnd()}…` : note}
          </p>
          {noteTruncated && (
            <Link
              href={href}
              className="mt-3 inline-block font-mono text-meta-sm tracking-caps ink-link uppercase"
            >
              Keep reading
            </Link>
          )}
        </section>
      )}

      <RatingStrip overall={show.overall_rating} aspects={aspects} />

      {companions.length > 0 && <CompanionLine companions={companions} viewerId={viewerId} />}
    </Frame>
  )
}

/** A mono caps label with the small orange square that marks user-chosen content. */
function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 type-label">
      <span aria-hidden="true" className="size-1.5 bg-signal" />
      {children}
    </h3>
  )
}

/** "You and Jon F. were there too" — the shared-night line. */
function CompanionLine({ companions, viewerId }: { companions: Companion[]; viewerId?: string }) {
  // The viewer first: "You and …" is the line that matters most
  const ordered = [...companions].sort(
    (a, b) => Number(b.userId === viewerId) - Number(a.userId === viewerId),
  )
  const shown = ordered.slice(0, 2)
  const rest = ordered.length - shown.length

  const names = shown.map((c, i) => (
    <span key={c.userId}>
      {i > 0 && (rest > 0 ? ", " : " and ")}
      <Link href={c.href} className="font-semibold text-foreground hover:text-signal">
        {c.userId === viewerId
          ? "You"
          : personName({ username: c.username, display_name: c.displayName })}
      </Link>
    </span>
  ))

  return (
    <p className="flex items-center gap-2.5 border-t px-4 py-3.5 text-sm text-muted-foreground sm:px-6">
      <span aria-hidden="true" className="size-1.5 shrink-0 bg-signal" />
      <span>
        {names}
        {rest > 0 && ` and ${rest} ${rest === 1 ? "other" : "others"}`}{" "}
        {ordered.length === 1 && ordered[0].userId !== viewerId ? "was" : "were"} there too
      </span>
    </p>
  )
}
