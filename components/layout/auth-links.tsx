"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { buttonVariants } from "@/components/ui/button"
import { withNext } from "@/lib/next-path"

/**
 * Log in and Sign up for signed-out visitors. Both carry the page they're on,
 * so logging in from a shared show lands back on that show, not the feed.
 */
export function AuthLinks() {
  const pathname = usePathname()
  const next = pathname === "/login" || pathname === "/register" ? null : pathname

  return (
    <div className="flex items-center gap-2">
      <Link href={withNext("/login", next)} className={buttonVariants({ variant: "ghost" })}>
        Log in
      </Link>
      <Link href={withNext("/register", next)} className={buttonVariants()}>
        Sign up
      </Link>
    </div>
  )
}
