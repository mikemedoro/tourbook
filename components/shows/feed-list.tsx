"use client"

import { useState, useTransition } from "react"
import { Loader2 } from "lucide-react"

import { FeedEntry } from "@/components/shows/feed-entry"
import { Button } from "@/components/ui/button"
import type { FeedPage } from "@/lib/queries/feed"

interface FeedListProps {
  initial: FeedPage
  loadMore: (offset: number) => Promise<FeedPage>
  viewerId?: string
}

export function FeedList({ initial, loadMore, viewerId }: FeedListProps) {
  const [shows, setShows] = useState(initial.shows)
  const [companions, setCompanions] = useState(initial.companions)
  const [hasMore, setHasMore] = useState(initial.hasMore)
  const [isPending, startTransition] = useTransition()

  function handleLoadMore() {
    startTransition(async () => {
      const next = await loadMore(shows.length)
      // A show logged while the page was open shifts the offset by one, so the
      // next page can repeat the last entry. Drop anything already shown.
      setShows((prev) => {
        const seen = new Set(prev.map((s) => s.id))
        return [...prev, ...next.shows.filter((s) => !seen.has(s.id))]
      })
      setCompanions((prev) => ({ ...prev, ...next.companions }))
      setHasMore(next.hasMore)
    })
  }

  return (
    <div className="flex flex-col gap-14 sm:gap-20">
      {shows.map((show) => (
        <FeedEntry key={show.id} show={show} companions={companions[show.id]} viewerId={viewerId} />
      ))}

      {hasMore && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={handleLoadMore} disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            {isPending ? "Loading…" : "Older shows"}
          </Button>
        </div>
      )}
    </div>
  )
}
