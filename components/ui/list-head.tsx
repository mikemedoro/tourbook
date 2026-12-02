import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * The head of a list: a label on the left, a count or note on the right, over
 * the heavy 3px rule. Used for the setlist, "Also there", search results and
 * notifications, so every list in the app starts the same way.
 */
export function ListHead({
  id,
  title,
  aside,
  as: Tag = "h2",
  className,
}: {
  /** Give the heading an id so the list's section can be labelled by it. */
  id?: string
  title: React.ReactNode
  aside?: React.ReactNode
  as?: "h2" | "h3"
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-4 border-b-3 border-foreground pb-2.5",
        className,
      )}
    >
      <Tag id={id} className="type-label text-foreground">
        {title}
      </Tag>
      {aside && <span className="type-label">{aside}</span>}
    </div>
  )
}
