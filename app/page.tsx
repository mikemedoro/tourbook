import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { LogoMark } from "@/components/brand/logo"
import { SampleShow } from "@/components/landing/sample-show"
import { StubStrip } from "@/components/landing/stub-strip"
import { PublicHeader } from "@/components/layout/site-shell"
import { FeedCard } from "@/components/shows/feed-card"
import { buttonVariants } from "@/components/ui/button"
import { ListHead } from "@/components/ui/list-head"
import { Skeleton } from "@/components/ui/skeleton"
import { getFeedPage } from "@/lib/queries/feed"
import { getViewer } from "@/lib/queries/viewer"
import { OPEN_GRAPH, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site"
import { cn } from "@/lib/utils"

/* ---------------------------------------------------------------------------
 * The landing page. Everything on it is a real part of the app: the hero's
 * sample show is drawn with the show page's components, "Logged lately" is
 * the live public feed, and the stubs are the shoebox's. The sample show and
 * stubs carry invented data, never a real user's.
 * ------------------------------------------------------------------------- */

/** The three latest public shows, from the same query as Recent shows. */
async function LoggedLately() {
  const { shows } = await getFeedPage("everyone", 0)
  const latest = shows.slice(0, 3)
  if (latest.length === 0) return null

  return (
    <section aria-labelledby="logged-lately" className="flex flex-col gap-7">
      <ListHead
        id="logged-lately"
        title="Logged lately"
        // Room under the link's offset underline, so it clears the heavy rule
        className="pb-4"
        aside={
          <Link href="/discover" className="ink-link">
            See all
          </Link>
        }
      />
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {latest.map((show) => (
          <FeedCard key={show.id} show={show} />
        ))}
      </div>
    </section>
  )
}

function LoggedLatelySkeleton() {
  return (
    <div className="flex flex-col gap-7" aria-busy="true" aria-label="Loading recent shows">
      <div className="border-b-3 border-accent pb-4">
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-80" />
        ))}
      </div>
    </div>
  )
}

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    ...OPEN_GRAPH,
    type: "website",
    url: "/",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
}

export default async function LandingPage() {
  // Signed in, the feed is home
  const viewer = await getViewer()
  if (viewer) redirect("/feed")

  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />

      <main className="flex flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-(--breakpoint-2xl) flex-col gap-32 px-4 pt-10 sm:gap-48 sm:px-8 sm:pt-24">
          {/* Hero: the promise, beside a sample of what it looks like */}
          <section
            aria-labelledby="hero-title"
            className="grid items-start gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]"
          >
            <div className="flex flex-col gap-7 xl:pt-2">
              <h1
                id="hero-title"
                className="type-headliner text-5xl text-balance sm:text-7xl md:text-8xl xl:text-7xl"
              >
                Log every show you’ve ever been to
              </h1>
              <p className="max-w-lg text-lg leading-snug text-muted-foreground sm:text-2xl">
                with the setlist, your ratings, and the bit you’d otherwise forget by Tuesday
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Link
                  href="/register"
                  className={buttonVariants({ variant: "signal", size: "lg" })}
                >
                  Start your Tourbook
                </Link>
                <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
                  Log in
                </Link>
              </div>
            </div>
            <SampleShow />
          </section>

          <Suspense fallback={<LoggedLatelySkeleton />}>
            <LoggedLately />
          </Suspense>
        </div>

        {/* The shoebox: a pile of stubs, run out to the window's edges */}
        <section aria-labelledby="shoebox" className="mt-32 pb-32 sm:mt-48 sm:pb-48">
          <div className="mx-auto w-full max-w-(--breakpoint-2xl) px-4 sm:px-8">
            <ListHead id="shoebox" title="The shoebox" />
            <div className="flex flex-col gap-4 pt-8 pb-12 sm:pb-20 lg:flex-row lg:items-baseline lg:justify-between lg:gap-12">
              <p className="max-w-xl text-2xl leading-snug sm:text-3xl">
                Every show you log prints a stub.
              </p>
              <p className="max-w-md text-lg text-muted-foreground">
                Shuffle them into a pile, tidy them into rows, or double-tap one to open the show.
                Milestone shows get a stamp.
              </p>
            </div>
          </div>
          <StubStrip />
        </section>

        {/* Closing: a band one step darker than the page, centred */}
        <section
          aria-labelledby="closing"
          className="grow border-t bg-band px-4 py-32 sm:px-8 sm:py-52"
        >
          <div className="mx-auto flex max-w-5xl flex-col items-center gap-8 text-center">
            <LogoMark className="h-12" />
            <h2
              id="closing"
              className="max-w-4xl type-headliner text-5xl text-balance sm:text-7xl lg:text-8xl"
            >
              Start with the last show you went to
            </h2>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
              Once the setlist is in front of you, you’ll remember more than you think. Work
              backwards from there.
            </p>
            <Link
              href="/register"
              className={cn(buttonVariants({ variant: "signal", size: "lg" }), "mt-2")}
            >
              Start your Tourbook
            </Link>
            <p className="type-label">Free · Setlists from setlist.fm</p>
          </div>
        </section>
      </main>
    </div>
  )
}
