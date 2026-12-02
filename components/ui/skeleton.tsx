import { cn } from "@/lib/utils"

/**
 * Placeholder block for streamed content.
 *
 * A flat --accent block rather than a shimmer gradient: close to the page and
 * card tones on purpose, so a wall of these reads as pending, not broken.
 */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="skeleton" className={cn("animate-pulse bg-accent", className)} {...props} />
  )
}
