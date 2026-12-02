import { Skeleton } from "@/components/ui/skeleton"

/**
 * Fallbacks for the streamed sections of the profile.
 *
 * Each mirrors the real component's box model so the page does not jump when
 * the data lands. That is the whole reason these exist instead of one spinner.
 */

export function FriendsSkeleton() {
  return <Skeleton className="h-3 w-48" />
}

/** Matches the archive: control band, column heads, one year of rows. */
export function ArchiveSkeleton() {
  return (
    <div className="flex flex-col gap-12 sm:gap-16" aria-busy="true" aria-label="Loading shows">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1.5">
          {[16, 18, 17, 16].map((w, i) => (
            <Skeleton key={i} className="h-8" style={{ width: `${w * 4}px` }} />
          ))}
        </div>
        <Skeleton className="h-9 w-full sm:w-72" />
      </div>
      <div>
        <div className="border-b border-rule pb-2.5">
          <Skeleton className="h-3 w-full max-w-md" />
        </div>
        <div className="flex items-baseline gap-4 border-b-3 border-accent pt-7 pb-3">
          <Skeleton className="h-9 w-24" />
        </div>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex min-h-19 items-center gap-4 border-b py-3 md:gap-6">
            <Skeleton className="h-10 w-12 shrink-0" />
            <Skeleton className="h-5 flex-1" />
            <Skeleton className="h-4 w-56 max-md:hidden" />
            <Skeleton className="h-4 w-8" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Matches a FeedEntry: frame, top strip, poster line, fact cells. */
function FeedEntrySkeleton() {
  return (
    <div className="border bg-card">
      <div className="flex h-11 items-center justify-between border-b px-4 sm:px-6">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-36" />
      </div>
      <div className="px-4 pt-6 pb-5 sm:px-6 sm:pt-7 sm:pb-6">
        <Skeleton className="h-10 w-3/4 sm:h-14" />
        <Skeleton className="mt-3 h-4 w-1/3" />
      </div>
      <div className="grid grid-cols-2 gap-px border-t bg-border sm:grid-cols-facts-3">
        {["col-span-2 sm:col-span-1", "", ""].map((c, i) => (
          <div key={i} className={`flex flex-col gap-2 bg-card px-4 py-3 sm:px-6 ${c}`}>
            <Skeleton className="h-3 w-12" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function FeedSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-14 sm:gap-20" aria-busy="true" aria-label="Loading shows">
      {Array.from({ length: cards }).map((_, i) => (
        <FeedEntrySkeleton key={i} />
      ))}
    </div>
  )
}
