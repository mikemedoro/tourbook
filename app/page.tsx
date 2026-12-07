import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { Logo } from "@/components/brand/logo"
import { PublicHeader } from "@/components/layout/site-shell"
import { FeedCard } from "@/components/shows/feed-card"
import { buttonVariants } from "@/components/ui/button"
import { Frame, FrameBar, FrameFacts } from "@/components/ui/frame"
import { ListHead } from "@/components/ui/list-head"
import { Skeleton } from "@/components/ui/skeleton"
import { getFeedPage } from "@/lib/queries/feed"
import { getViewer } from "@/lib/queries/viewer"
import { OPEN_GRAPH, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/site"
import { cn } from "@/lib/utils"

/* ---------------------------------------------------------------------------
 * The landing page, set as tonight's day sheet. Everything on it is a real
 * part of the app: the hero is a Frame and "Logged lately" is the live
 * public feed.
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
      <div className="border-b-3 border-accent pb-2.5">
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

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-24 px-4 pt-10 sm:gap-32 sm:px-8 sm:pt-16">
        {/* Hero: tonight's day sheet */}
        <Frame aria-labelledby="hero-title">
          <FrameBar>
            <span className="bg-foreground px-1.5 py-0.5 font-mono text-meta-sm tracking-caps text-background uppercase">
              Show 1
            </span>
            <span className="type-label">Doors 7PM</span>
          </FrameBar>
          <div className="px-4 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-10">
            <h1 id="hero-title" className="type-headliner text-5xl sm:text-7xl lg:text-8xl">
              Every show you’ve ever been to
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-snug text-muted-foreground sm:text-2xl">
              with the setlist, your ratings, and the bit you’d otherwise forget by Tuesday
            </p>
          </div>
          <FrameFacts
            className="sm:grid-cols-4"
            facts={[
              { label: "Venue", value: "Wherever you were" },
              { label: "Setlist", value: "Filled in from setlist.fm" },
              { label: "Ratings", value: "Out of 5, four ways" },
              { label: "Costs", value: "Nothing" },
            ]}
          />
          <div className="flex flex-col gap-3 border-t px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:px-6 sm:py-5">
            <Link href="/register" className={buttonVariants({ variant: "signal", size: "lg" })}>
              Start your Tourbook
            </Link>
            <Link href="/login" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Log in
            </Link>
          </div>
        </Frame>

        <Suspense fallback={<LoggedLatelySkeleton />}>
          <LoggedLately />
        </Suspense>

        {/* Closing */}
        <section className="flex flex-col items-start gap-6 border-t-3 border-foreground pt-16 pb-24">
          <h2 className="max-w-4xl type-headliner text-5xl sm:text-7xl">
            Start with the last show you went to
          </h2>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            Once the setlist is in front of you, you’ll remember more than you think. Work backwards
            from there.
          </p>
          <Link
            href="/register"
            className={cn(buttonVariants({ variant: "signal", size: "lg" }), "mt-2")}
          >
            Start your Tourbook
          </Link>
        </section>
      </main>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t px-4 py-7 sm:px-8">
        <Logo />
        <span className="type-label">Setlist data from setlist.fm</span>
      </footer>
    </div>
  )
}
