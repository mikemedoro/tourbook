import Link from "next/link"

import { Logo } from "@/components/brand/logo"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-5">
      <Link href="/" aria-label="Tourbook home">
        <Logo />
      </Link>
      <EmptyState
        title="Page not found"
        description="That link doesn’t go anywhere. It might’ve moved, or it never existed."
        action={
          <Link href="/" className={buttonVariants()}>
            Go home
          </Link>
        }
      />
    </div>
  )
}
