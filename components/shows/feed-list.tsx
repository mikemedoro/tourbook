"use client"

import { useState, useTransition } from "react"
import { Loader2 } from "lucide-react"

import { loadMoreFeedShows } from "@/app/actions"
import { ShowCard } from "@/components/shows/show-card"
import { Button } from "@/components/ui/button"
import { ShowWithSongs } from "@/types/database"

interface FeedListProps {
  initialShows: ShowWithSongs[]
  initialHasMore: boolean
  loadMore?: (offset: number) => Promise<{ shows: ShowWithSongs[]; hasMore: boolean }>
}

export function FeedList({
  initialShows,
  initialHasMore,
  loadMore = loadMoreFeedShows,
}: FeedListProps) {
  const [shows, setShows] = useState(initialShows)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [isPending, startTransition] = useTransition()

  function handleLoadMore() {
    startTransition(async () => {
      const result = await loadMore(shows.length)
      setShows((prev) => [...prev, ...result.shows])
      setHasMore(result.hasMore)
    })
  }

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      {shows.map((show) => (
        <ShowCard key={show.id} show={show} />
      ))}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button variant="outline" onClick={handleLoadMore} disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Load more
          </Button>
        </div>
      )}
    </div>
  )
}
