"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Bell, Search } from "lucide-react"
import { toast } from "sonner"

import { Logo } from "@/components/brand/logo"
import { HeaderSearch } from "@/components/layout/header-search"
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
 * The masthead of the day sheet. Destinations are words in mono caps; the
 * active one sits on a gold bar along the header's bottom rule. The two
 * utilities on the right are icons: people search (a field from lg, a link to
 * Find below that) and the alerts bell with its unread count. Log show is the
 * one gold button in the app. On phones the tab bar carries the navigation
 * and this bar keeps only the logo and the account menu.
 */
export function Navbar({ viewer }: { viewer: Viewer }) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    toast.success("Signed out. See you at the next show.")
    router.push("/")
    router.refresh()
  }

  const items = primaryNav(viewer.username)
  const unread = viewer.unreadNotifications
  const alertsActive = isNavActive(pathname, "/notifications")
  const findActive = isNavActive(pathname, "/find")
  const iconLink = (active: boolean) =>
    cn(
      "relative hidden size-9 items-center justify-center transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:inline-flex",
      active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
    )

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b bg-page px-5 sm:h-16 sm:px-6 md:px-8">
      <div className="flex h-full items-center gap-6 md:gap-8">
        <Link href="/feed" aria-label="Tourbook, go to feed" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Primary" className="hidden h-full items-stretch gap-5 sm:flex">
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

      <div className="flex items-center gap-2 md:gap-3">
        {viewer.username && (
          <div className="hidden lg:block">
            <HeaderSearch viewerId={viewer.id} />
          </div>
        )}
        <Link
          href="/find"
          aria-label="Find people"
          aria-current={findActive ? "page" : undefined}
          className={cn(iconLink(findActive), "lg:hidden")}
        >
          <Search aria-hidden="true" className="size-5" />
        </Link>

        <Link
          href="/notifications"
          aria-current={alertsActive ? "page" : undefined}
          aria-label={unread > 0 ? `Alerts, ${unread} unread` : "Alerts"}
          className={iconLink(alertsActive)}
        >
          <Bell aria-hidden="true" className="size-5" />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0 min-w-4 bg-signal px-0.5 text-center font-mono text-meta-sm leading-4 font-semibold text-background tabular-nums"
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
            {/* The tab bar has no room for it, and the header nav is hidden on phones */}
            <DropdownMenuItem render={<Link href="/shoebox" />} className="sm:hidden">
              Shoebox
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/settings" />}>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
