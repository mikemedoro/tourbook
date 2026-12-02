import Link from "next/link"

import { OverallScore } from "@/components/shows/rating-bars"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Frame, FrameBar, FrameFacts } from "@/components/ui/frame"
import { cityLabel } from "@/lib/archive"
import { cleanArtistName } from "@/lib/artist-tally"
import { formatShowDateLong, personName } from "@/lib/format"
import { showHref } from "@/lib/show-url"
import { getInitials, userAvatarColor } from "@/lib/utils"
import type { ShowWithSongs } from "@/types/database"

/**
 * A show at a glance: the feed entry's strip, headliner and facts, without the
 * notes, photo, highlights and full ratings. For places that show a few shows side by
 * side, like the landing page. The whole card opens the show.
 */
export function FeedCard({ show }: { show: ShowWithSongs }) {
  const author = show.profiles
  const songs = [...show.setlist_songs].sort((a, b) => a.position - b.position)
  const city = cityLabel(show)

  const foot = [
    show.overall_rating !== null && {
      label: "Overall",
      value: <OverallScore value={show.overall_rating} className="text-3xl" />,
      mono: true,
    },
    songs.length > 0 && {
      label: "Setlist",
      value: `${songs.length} ${songs.length === 1 ? "song" : "songs"}`,
      mono: true,
    },
  ].filter(Boolean) as { label: string; value: React.ReactNode; mono?: boolean }[]

  return (
    <Frame as="article" aria-labelledby={`card-${show.id}`} className="flex flex-col">
      <FrameBar className="px-4 sm:px-5">
        <time dateTime={show.show_date} className="font-mono text-meta-sm tracking-caps uppercase">
          {formatShowDateLong(show.show_date)}
        </time>
        {author && (
          <span className="flex min-w-0 items-center gap-2 text-sm">
            <Avatar className="size-6">
              <AvatarFallback style={userAvatarColor(author.username)}>
                {getInitials(author.display_name, author.username)}
              </AvatarFallback>
            </Avatar>
            <span className="truncate font-semibold">{personName(author)}</span>
          </span>
        )}
      </FrameBar>

      <div className="flex-1 px-4 pt-6 pb-5 sm:px-5">
        <h3 id={`card-${show.id}`} className="type-headliner text-4xl">
          <Link
            href={showHref(show)}
            className="outline-none after:absolute after:inset-0 hover:text-signal focus-visible:text-signal"
          >
            {cleanArtistName(show.artist_name)}
          </Link>
        </h3>
        {show.other_acts?.trim() && (
          <p className="mt-2 truncate text-muted-foreground">with {show.other_acts.trim()}</p>
        )}
      </div>

      <FrameFacts
        className={city ? "sm:grid-cols-2 sm:[&>div]:px-5" : "[&>div]:col-span-2 sm:[&>div]:px-5"}
        facts={[
          { label: "Venue", value: show.venue_name.trim() },
          ...(city ? [{ label: "City", value: city }] : []),
        ]}
      />
      {foot.length > 0 && (
        <FrameFacts
          className={
            foot.length === 1
              ? "[&>div]:col-span-2 sm:[&>div]:px-5"
              : "grid-cols-[auto_minmax(0,1fr)] sm:[&>div]:px-5"
          }
          facts={foot}
        />
      )}
    </Frame>
  )
}
