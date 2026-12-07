import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { loadMoreEveryoneShows } from "@/app/actions/feed"
import { PageHeader } from "@/components/layout/page-header"
import { FeedSkeleton } from "@/components/profile/profile-skeletons"
import { FeedList } from "@/components/shows/feed-list"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { getFeedPage } from "@/lib/queries/feed"
import { getViewer } from "@/lib/queries/viewer"
import { OPEN_GRAPH } from "@/lib/site"

async function DiscoverFeed() {
  const page = await getFeedPage("everyone", 0)

  if (page.shows.length === 0) {
    return (
      <EmptyState
        title="No shows yet"
        description="Somebody’s gotta go first. Might as well be you."
        action={
          <Link href="/register" className={buttonVariants()}>
            Sign up
          </Link>
        }
      />
    )
  }

  return <FeedList initial={page} loadMore={loadMoreEveryoneShows} />
}

/**
 * Every public show, newest logged first: the signed-out door into Tourbook.
 * Signed-in visitors get the same list as the Everyone view of their feed.
 */
const DESCRIPTION =
  "The latest shows people have logged on Tourbook, with setlists, ratings and photos."

export const metadata: Metadata = {
  title: "Recent shows",
  description: DESCRIPTION,
  alternates: { canonical: "/discover" },
  openGraph: {
    ...OPEN_GRAPH,
    type: "website",
    url: "/discover",
    title: "Recent shows on Tourbook",
    description: DESCRIPTION,
  },
}

export default async function DiscoverPage() {
  const viewer = await getViewer()
  if (viewer) redirect("/feed?view=everyone")

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        title="Recent shows"
        description="Every public show on Tourbook, most recent first."
      />

      <Suspense fallback={<FeedSkeleton />}>
        <DiscoverFeed />
      </Suspense>
    </div>
  )
}
