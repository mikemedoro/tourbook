"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { toast } from "sonner"

import { Wordmark } from "@/components/brand/wordmark"
import { isNavActive, primaryNav } from "@/components/layout/nav-items"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Viewer } from "@/lib/queries/viewer"
import { createClient } from "@/lib/supabase/client"
import { cn, getInitials, userAvatarColor } from "@/lib/utils"

/**
 * The masthead of the day sheet. Words, not icons, set in mono caps; the active
 * item sits on an orange bar along the header's bottom rule. Log show is the
 * one orange button in the app. On phones the tab bar carries the navigation
 * and this bar keeps only the wordmark and the account menu.
 */
export function Navbar({ viewer }: { viewer: Viewer }) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    toast.success("Signed out.")
    router.push("/")
    router.refresh()
  }

  const items = primaryNav(viewer.username)
  const unread = viewer.unreadNotifications
  const alertsActive = isNavActive(pathname, "/notifications")

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b bg-background px-5 sm:h-16 sm:px-6 md:px-8">
      <div className="flex h-full items-center gap-6 md:gap-10">
        <Link href="/feed" aria-label="Tourbook, go to feed" className="shrink-0">
          <Wordmark />
        </Link>

        <nav aria-label="Primary" className="hidden h-full items-stretch gap-5 sm:flex md:gap-7">
          {items.map((item) => {
            const active = isNavActive(pathname, item.href, item.match)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px flex items-center border-b-2 font-mono text-meta-sm tracking-label whitespace-nowrap uppercase transition-colors",
                  active
                    ? "border-signal text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 md:gap-4">
        <Link
          href="/notifications"
          aria-current={alertsActive ? "page" : undefined}
          aria-label={unread > 0 ? `Alerts, ${unread} unread` : "Alerts"}
          className={cn(
            "hidden items-center gap-1.5 font-mono text-meta-sm tracking-label whitespace-nowrap uppercase transition-colors sm:inline-flex",
            alertsActive ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          Alerts
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="min-w-5 bg-signal px-1 text-center leading-5 font-semibold text-background tabular-nums"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Link>

        <Link
          href="/log-show"
          className={cn(buttonVariants({ variant: "signal" }), "hidden sm:inline-flex")}
        >
          + Log<span className="max-md:hidden"> show</span>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Account"
            className="focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Avatar className="size-9">
              <AvatarFallback
                style={viewer.username ? userAvatarColor(viewer.username) : undefined}
              >
                {viewer.username ? getInitials(viewer.displayName, viewer.username) : "?"}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {viewer.username && (
              <DropdownMenuItem
                render={<Link href={`/profile/${viewer.username}`} />}
                className="flex-col items-start gap-0.5"
              >
                <span className="w-full truncate text-sm font-semibold">
                  {viewer.displayName || `@${viewer.username}`}
                </span>
                {viewer.displayName && (
                  <span className="w-full truncate font-mono text-meta text-muted-foreground">
                    @{viewer.username}
                  </span>
                )}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/settings" />}>Profile settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
