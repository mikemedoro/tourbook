import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"

/**
 * Covers a deleted show, a bad link, and a show the viewer may not see. Like
 * the profile route, these get the same answer so a private show's existence
 * is never revealed.
 */
export default function ShowNotFound() {
  return (
    <EmptyState
      title="Show not found"
      description="It might’ve been deleted, or it’s on a private profile."
      action={
        <Link href="/feed" className={buttonVariants({ variant: "outline" })}>
          Back to feed
        </Link>
      }
    />
  )
}
