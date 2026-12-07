import type { Metadata } from "next"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import { Suspense } from "react"
import { formatDistanceToNowStrict } from "date-fns"

import { TicketStub } from "@/components/shoebox/ticket-stub"
import { SetlistProgramme } from "@/components/shows/setlist-programme"
import { ShowPhoto } from "@/components/shows/show-photo"
import { ShowVerdict } from "@/components/shows/show-verdict"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { Frame, FrameBar, FrameFacts, Serial } from "@/components/ui/frame"
import { ListHead } from "@/components/ui/list-head"
import { cleanArtistName } from "@/lib/artist-tally"
import { formatPlace, formatShowDateLong, personName } from "@/lib/format"
import { showPhotoUrl } from "@/lib/photos"
import { getAlsoThere, getShow, getShowNumber } from "@/lib/queries/show"
import { getViewer } from "@/lib/queries/viewer"
import { showHref } from "@/lib/show-url"
import { excerpt, OPEN_GRAPH } from "@/lib/site"
import { toTicket, type Ticket } from "@/lib/ticket"
import { cn, getInitials, userAvatarColor } from "@/lib/utils"
import type { ShowWithSongs } from "@/types/database"

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const show = await getShow(id)
  if (!show) return { title: "Show not found" }
  const title = `${show.artist_name} at ${show.venue_name.trim()}, ${formatShowDateLong(show.show_date)}`
  const by = show.profiles ? `, logged by ${personName(show.profiles)}` : ""
  // The facts first, so a short or cryptic note still makes a useful snippet
  const facts = `${title}${by} on Tourbook.`
  const note = show.notes?.trim()
  // Whatever of the note fits in a 160-character description, quotes included
  const room = 160 - facts.length - 3
  const description = note && room >= 20 ? `${facts} “${excerpt(note, room)}”` : facts
  const href = showHref(show)
  // The first photo from the night makes a better card than the site's own
  const photo = show.show_photos[0]
  return {
    title,
    description,
    alternates: { canonical: href },
    openGraph: {
      ...OPEN_GRAPH,
      type: "article",
      url: href,
      title,
      description,
      ...(photo && { images: [{ url: showPhotoUrl(photo.storage_path), alt: title }] }),
    },
  }
}

/* ---------------------------------------------------------------------------
 * Streamed: the two count queries and the same-night lookup are the slow part,
 * and nothing above the fold waits on them.
 * ------------------------------------------------------------------------- */

async function SerialSection({ show }: { show: ShowWithSongs }) {
  const number = await getShowNumber(show.user_id, show.show_date, show.created_at)
  return number !== null ? <Serial n={number.n} total={number.total} /> : null
}

/** The stub, once its show number is in. Until then it's drawn without one. */
async function TicketSection({
  show,
  ticket,
  isOwner,
}: {
  show: ShowWithSongs
  ticket: Ticket
  isOwner: boolean
}) {
  const number = await getShowNumber(show.user_id, show.show_date, show.created_at)
  return <TicketStub ticket={{ ...ticket, no: number?.n ?? null }} keepsake stamp={isOwner} />
}

async function AlsoThereSection({
  show,
  viewerId,
}: {
  show: ShowWithSongs
  viewerId: string | undefined
}) {
  const others = await getAlsoThere(show.user_id, show.show_date, show.venue_name, show.setlist_id)
  if (others.length === 0) return null

  return (
    <section aria-labelledby="also-there" className="flex flex-col">
      <ListHead id="also-there" title="Also there" aside={`${others.length} on Tourbook`} />
      <ul className="flex flex-col">
        {others.map((o) => {
          const p = o.profiles!
          const isViewer = o.user_id === viewerId
          const otherAct = o.artist_name.toLowerCase() !== show.artist_name.toLowerCase()
          return (
            <li key={o.id} className="flex items-center gap-3 border-b py-2.5">
              <Avatar className="size-7">
                <AvatarFallback style={userAvatarColor(p.username)}>
                  {getInitials(p.display_name, p.username)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 text-sm">
                <Link href={showHref(o)} className="font-semibold hover:text-signal">
                  {isViewer ? "You" : personName(p)}
                </Link>
                <span className="text-muted-foreground">
                  {otherAct ? ` logged ${o.artist_name}` : ""}
                </span>
              </div>
              <span className="shrink-0 type-spec text-muted-foreground tabular-nums">
                {o.overall_rating ? `${o.overall_rating}/5` : "Not rated"}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* ------------------------------------------------------------------------- */

export default async function ShowPage({ params }: Props) {
  const { id } = await params
  const [show, viewer] = await Promise.all([getShow(id), getViewer()])
  if (!show) notFound()

  // Old uuid links, and slugs gone stale after an edit, land on the current URL
  const href = showHref(show)
  if (`/show/${id}` !== href) permanentRedirect(href)

  const isOwner = viewer?.id === show.user_id
  const author = show.profiles
  const photos = show.show_photos
  const [leadPhoto, ...morePhotos] = photos
  const hasSetlist = show.setlist_songs.length > 0
  const place = formatPlace(show)
  const photoAlt = `${show.artist_name} at ${show.venue_name.trim()}`
  const shortDate = formatShowDateLong(show.show_date)
  const songCount = show.setlist_songs.length
  const highlightCount = show.setlist_songs.filter((s) => s.is_highlighted).length
  // Same id, same stub: the paper and the tear match this show's one in the shoebox
  const ticket = toTicket({
    id: show.id,
    href,
    no: null,
    date: show.show_date,
    artist: cleanArtistName(show.artist_name),
    otherActs: show.other_acts?.trim() || null,
    venue: show.venue_name.trim(),
    cityName: show.venue_city?.trim() ?? "",
  })
  const stickyAside = hasSetlist && songCount > 12 && morePhotos.length === 0

  const facts = [
    {
      label: "Date",
      value: <time dateTime={show.show_date}>{shortDate}</time>,
      mono: true,
      wide: !hasSetlist,
    },
    { label: "Venue", value: show.venue_name.trim(), wide: true },
    ...(place ? [{ label: "City", value: place, wide: true }] : []),
    ...(hasSetlist
      ? [
          {
            label: "Setlist",
            value: `${songCount} ${songCount === 1 ? "song" : "songs"}`,
            mono: true,
          },
        ]
      : []),
  ]

  return (
    <article className="flex flex-col gap-6 sm:gap-8">
      {/* Whose show this is, and the owner's way in to change it */}
      <div className="flex items-center justify-between gap-4">
        {author ? (
          <Link
            href={`/profile/${author.username}`}
            className="group flex min-w-0 items-center gap-2.5"
          >
            <Avatar className="size-6">
              <AvatarFallback style={userAvatarColor(author.username)}>
                {getInitials(author.display_name, author.username)}
              </AvatarFallback>
            </Avatar>
            <span className="truncate text-sm">
              <span className="text-muted-foreground">Logged by </span>
              <span className="font-semibold group-hover:text-signal">
                {isOwner ? "you" : personName(author)}
              </span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {isOwner && (
          <Link
            href={`${href}/edit`}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Edit show
          </Link>
        )}
      </div>

      {/* The sheet: the night's facts, framed */}
      <Frame as="div">
        <FrameBar>
          <div className="flex items-center gap-2">
            <Suspense fallback={null}>
              <SerialSection show={show} />
            </Suspense>
            {!show.is_public && (
              <span className="border border-rule px-1.5 py-px font-mono text-meta-sm tracking-caps uppercase">
                Private
              </span>
            )}
          </div>
          <span className="type-label">
            Logged{" "}
            <time dateTime={show.created_at} suppressHydrationWarning>
              {formatDistanceToNowStrict(new Date(show.created_at), { addSuffix: true })}
            </time>
          </span>
        </FrameBar>

        {leadPhoto && (
          <div className="border-b">
            <ShowPhoto
              storagePath={leadPhoto.storage_path}
              alt={photoAlt}
              aspect="wide"
              sizes="(max-width: 1024px) 100vw, 1024px"
            />
          </div>
        )}

        <header className="px-4 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-10">
          <h1 className="type-headliner text-5xl text-balance sm:text-6xl lg:text-8xl">
            {show.artist_name}
          </h1>
          {show.other_acts && (
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground sm:text-xl">
              with {show.other_acts}
            </p>
          )}
        </header>

        <FrameFacts
          facts={facts}
          className={cn(
            "grid-flow-row-dense sm:grid-flow-row",
            facts.length === 4 && "sm:grid-cols-[12rem_minmax(0,1.6fr)_minmax(0,1.6fr)_8rem]",
            facts.length === 3 && "sm:grid-cols-[12rem_minmax(0,1.6fr)_minmax(0,1.6fr)]",
            facts.length === 2 && "sm:grid-cols-[12rem_minmax(0,1fr)]",
          )}
        />

        {show.notes ? (
          <section aria-label="Notes" className="border-t px-4 pt-5 pb-7 sm:px-6 sm:pt-6 sm:pb-9">
            <h2 className="flex items-center gap-2 type-label">
              <span aria-hidden="true" className="size-1.5 bg-signal" />
              Notes
            </h2>
            <p className="mt-3 max-w-2xl type-memory whitespace-pre-line sm:text-3xl sm:leading-tight">
              {show.notes}
            </p>
          </section>
        ) : (
          isOwner && (
            <p className="border-t px-4 py-4 text-sm text-muted-foreground sm:px-6">
              Nothing written yet.{" "}
              <Link href={`${href}/edit`} className="ink-link">
                Add a note
              </Link>{" "}
              while you still remember it.
            </p>
          )
        )}
      </Frame>

      <div
        className={cn(
          "mt-4 grid grid-cols-1 gap-10",
          hasSetlist && "md:grid-cols-[minmax(0,1fr)_20rem] md:gap-10",
        )}
      >
        {/* The verdict and company. First in the DOM so the score leads on a
            phone; right-hand column on wider screens, beside the setlist. */}
        <aside
          className={cn(
            "flex flex-col gap-12 md:order-2",
            // Beside a long setlist, keep the verdict in view. Only when the
            // column is short enough to fit the screen: a sticky column taller
            // than the viewport hides its own bottom.
            stickyAside && "md:sticky md:top-24 md:self-start",
          )}
        >
          <ShowVerdict
            show={show}
            songCount={songCount}
            highlightCount={highlightCount}
            isOwner={isOwner}
            ownerName={author ? personName(author) : "The owner"}
          />

          {/* The night as a ticket stub. It repeats the sheet above, so it's
              hidden from screen readers. */}
          <div aria-hidden="true">
            <Suspense fallback={<TicketStub ticket={ticket} keepsake />}>
              <TicketSection show={show} ticket={ticket} isOwner={isOwner} />
            </Suspense>
          </div>

          {morePhotos.length > 0 && (
            <div className="grid grid-cols-3 gap-1.5 md:grid-cols-2">
              {morePhotos.map((photo, i) => (
                <ShowPhoto
                  key={photo.id}
                  storagePath={photo.storage_path}
                  alt={`${photoAlt}, photo ${i + 2}`}
                  aspect="square"
                  sizes="(max-width: 768px) 33vw, 160px"
                />
              ))}
            </div>
          )}

          <Suspense fallback={null}>
            <AlsoThereSection show={show} viewerId={viewer?.id} />
          </Suspense>

          {/* Beside the setlist on wide screens; after it on phones */}
          {!viewer && <SignUpInvite className="max-md:hidden" />}
        </aside>

        {hasSetlist && (
          <section aria-labelledby="setlist" className="flex flex-col md:order-1">
            <ListHead
              id="setlist"
              title="Setlist"
              aside={
                [
                  show.setlist_id && "Via setlist.fm",
                  highlightCount > 0 &&
                    `${highlightCount} ${highlightCount === 1 ? "highlight" : "highlights"}`,
                ]
                  .filter(Boolean)
                  .join(" · ") || `${songCount} songs`
              }
            />
            <SetlistProgramme songs={show.setlist_songs} />
          </section>
        )}
      </div>

      {!viewer && <SignUpInvite className="md:hidden" />}
    </article>
  )
}

function SignUpInvite({ className }: { className?: string }) {
  return (
    <section className={cn("border-t-3 border-signal pt-4", className)}>
      <h2 className="type-title text-2xl">Start your Tourbook</h2>
      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
        Tourbook is a logbook for live music. Keep every show you’ve been to, the songs that
        mattered, and who was there.
      </p>
      <Link href="/register" className={cn(buttonVariants({ variant: "signal" }), "mt-4")}>
        Sign up, it’s free
      </Link>
    </section>
  )
}
