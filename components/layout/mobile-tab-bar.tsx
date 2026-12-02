"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { isNavActive, primaryNav } from "@/components/layout/nav-items"
import type { Viewer } from "@/lib/queries/viewer"
import { cn } from "@/lib/utils"

/**
 * Five words on a rule, like the tabs on a set of index cards. The active tab
 * gets a signal bar along the top edge; Log is a solid orange cell, the one
 * action in the bar. No icons: the labels are short enough to read at a glance, and a
 * row of stock glyphs was the most generic thing in the app.
 */
export function MobileTabBar({ viewer }: { viewer: Viewer }) {
  const pathname = usePathname()
  const [feed, profile, find] = primaryNav(viewer.username)
  const unread = viewer.unreadNotifications

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-background sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="flex">
        <Tab href={feed.href} label="Feed" active={isNavActive(pathname, feed.href)} />
        <Tab href={profile.href} label="My shows" active={isNavActive(pathname, profile.href)} />
        <li className="flex-auto">
          <Link
            href="/log-show"
            aria-current={isNavActive(pathname, "/log-show") ? "page" : undefined}
            className="flex h-14 items-center justify-center bg-signal px-1.5 font-mono text-meta-sm font-semibold tracking-caps whitespace-nowrap text-primary-foreground uppercase focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          >
            + Log
          </Link>
        </li>
        <Tab href={find.href} label="Find" active={isNavActive(pathname, find.href)} />
        <Tab
          href="/notifications"
          label="Alerts"
          active={isNavActive(pathname, "/notifications")}
          count={unread}
        />
      </ul>
    </nav>
  )
}

function Tab({
  href,
  label,
  active,
  count = 0,
}: {
  href: string
  label: string
  active: boolean
  count?: number
}) {
  return (
    <li className="flex-auto">
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        aria-label={count > 0 ? `${label}, ${count} unread` : undefined}
        className={cn(
          "relative flex h-14 items-center justify-center gap-1 px-1.5 font-mono text-meta-sm tracking-caps whitespace-nowrap uppercase transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
          active ? "font-semibold text-foreground" : "text-muted-foreground",
        )}
      >
        {active && (
          <span aria-hidden="true" className="absolute inset-x-2 -top-px h-0.75 bg-signal" />
        )}
        {label}
        {count > 0 && (
          <span
            aria-hidden="true"
            className="min-w-4 bg-signal px-0.5 text-center font-mono text-meta-sm leading-4 font-semibold text-background tabular-nums"
          >
            {count > 9 ? "9+" : count}
          </span>
        )}
      </Link>
    </li>
  )
}
