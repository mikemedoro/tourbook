import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { Suspense } from "react"

import { loadMoreEveryoneShows, loadMoreFeedShows } from "@/app/actions/feed"
import { PageHeader } from "@/components/layout/page-header"
import { FeedSkeleton } from "@/components/profile/profile-skeletons"
import { FeedList } from "@/components/shows/feed-list"
import { OnThisDay } from "@/components/shows/on-this-day"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { cityLabel } from "@/lib/archive"
import { cleanArtistName } from "@/lib/artist-tally"
import { isAnniversary, todayIn, TZ_COOKIE } from "@/lib/on-this-day"
import { getFeedPage } from "@/lib/queries/feed"
import { getViewer } from "@/lib/queries/viewer"
import { showHref } from "@/lib/show-url"
import { createClient } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

type View = "following" | "everyone"

const VIEWS: { value: View; label: string; href: string }[] = [
  { value: "following", label: "Following", href: "/feed" },
  { value: "everyone", label: "Everyone", href: "/feed?view=everyone" },
]

interface Props {
  searchParams: Promise<{ view?: string | string[] }>
}

/**
 * The feed query joins setlist songs and photos across many people, so it is
 * the slowest thing on the page. Streaming it lets the header and the switch
 * paint immediately.
 */
async function Feed({ view, viewerId }: { view: View; viewerId: string }) {
  const page = await getFeedPage(view, 0)

  if (page.shows.length === 0) {
    return view === "following" ? (
      <EmptyState
        title="Pretty quiet in here"
        description="Log the last show you went to, or follow a few friends to see theirs. In the meantime, see what everyone else has been out to."
        action={
          <>
            <Link href="/log-show" className={buttonVariants()}>
              Log a show
            </Link>
            <Link href="/feed?view=everyone" className={buttonVariants({ variant: "outline" })}>
              See everyone
            </Link>
          </>
        }
      />
    ) : (
      <EmptyState
        title="No shows yet"
        description="Somebody’s gotta go first. Might as well be you."
        action={
          <Link href="/log-show" className={buttonVariants()}>
            Log a show
          </Link>
        }
      />
    )
  }

  return (
    <FeedList
      // A fresh list per view, so switching never mixes the two
      key={view}
      initial={page}
      loadMore={view === "following" ? loadMoreFeedShows : loadMoreEveryoneShows}
      viewerId={viewerId}
    />
  )
}

/** The viewer's own shows from today's date in earlier years, in their time zone. */
async function Anniversaries({ viewerId }: { viewerId: string }) {
  const supabase = await createClient()
  // Every one of the viewer's shows, but only the columns shown here: the
  // month-and-day match happens below, in the viewer's time zone
  const [{ data }, cookieStore] = await Promise.all([
    supabase
      .from("shows")
      .select(
        "short_id, artist_name, venue_name, venue_city, venue_state, venue_country, show_date",
      )
      .eq("user_id", viewerId)
      .order("show_date", { ascending: false }),
    cookies(),
  ])
  const today = todayIn(cookieStore.get(TZ_COOKIE)?.value)
  const shows = (data ?? [])
    .filter((r) => isAnniversary(r.show_date, today))
    .map((r) => ({
      href: showHref(r),
      date: r.show_date,
      artist: cleanArtistName(r.artist_name),
      venue: r.venue_name.trim(),
      city: cityLabel(r),
    }))
  return shows.length > 0 ? <OnThisDay shows={shows} today={today} /> : null
}

export const metadata: Metadata = { title: "Feed" }

export default async function FeedPage({ searchParams }: Props) {
  const { view: raw } = await searchParams
  const view: View = raw === "everyone" ? "everyone" : "following"
  // The (app) layout has already required a viewer; this is the cached copy
  const viewer = (await getViewer())!

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <div className="flex flex-col gap-5">
        <PageHeader title="Feed" />

        {/* The day sheet's control strip: heavy rule above, hairline below */}
        <div className="grid grid-cols-1 border-t-3 border-b border-t-foreground sm:grid-cols-2">
          <div className="py-3.5 sm:border-r sm:pr-4">
            <p id="feed-showing" className="type-label">
              Showing
            </p>
            <nav aria-labelledby="feed-showing" className="mt-2 flex gap-1.5">
              {VIEWS.map((v) => {
                const active = v.value === view
                return (
                  <Link
                    key={v.value}
                    href={v.href}
                    aria-current={active ? "page" : undefined}
                    scroll={false}
                    className={cn(
                      "flex h-8 items-center border px-2.5 font-mono text-meta-sm tracking-caps uppercase transition-colors",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-rule text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {v.label}
                  </Link>
                )
              })}
            </nav>
          </div>
          <div className="border-t py-3.5 sm:border-t-0 sm:pl-4">
            <p className="type-label">Sorted by</p>
            <p className="mt-2 font-mono text-meta sm:mt-3.5">
              {view === "following"
                ? "Show date · you + people you follow"
                : "Show date · everyone"}
            </p>
          </div>
        </div>
      </div>

      {/* One boundary, so On this day arrives with the feed and never pushes it down */}
      <Suspense key={view} fallback={<FeedSkeleton />}>
        <Anniversaries viewerId={viewer.id} />
        <Feed view={view} viewerId={viewer.id} />
      </Suspense>
    </div>
  )
}
