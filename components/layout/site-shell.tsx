import Link from "next/link"

import { Logo } from "@/components/brand/logo"
import { AuthLinks } from "@/components/layout/auth-links"
import { MobileTabBar } from "@/components/layout/mobile-tab-bar"
import { Navbar } from "@/components/layout/navbar"
import type { Viewer } from "@/lib/queries/viewer"
import { cn } from "@/lib/utils"

/**
 * Page chrome for every app route. Signed in: the full navigation, plus the tab
 * bar on phones. Signed out (public show pages, Discover): a slim header that
 * invites people in, and no tab bar, so the extra bottom padding goes too.
 */
export function SiteShell({
  viewer,
  children,
}: {
  viewer: Viewer | null
  children: React.ReactNode
}) {
  return (
    // Clip sideways overflow, so a full-bleed section (the shoebox) can't add a
    // horizontal scrollbar; clip, unlike hidden, leaves the sticky header working
    <div className="flex min-h-screen flex-col overflow-x-clip">
      {viewer ? <Navbar viewer={viewer} /> : <PublicHeader />}
      <main
        className={cn(
          "container mx-auto max-w-5xl flex-1 px-4 pt-8 sm:px-6 sm:pt-14 sm:pb-24",
          viewer ? "pb-28" : "pb-16",
        )}
      >
        {children}
      </main>
      {viewer && <MobileTabBar viewer={viewer} />}
    </div>
  )
}

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b bg-page px-5 sm:h-16 sm:px-8">
      <div className="flex items-center gap-10">
        <Link href="/" aria-label="Tourbook home">
          <Logo />
        </Link>
        <Link
          href="/discover"
          className="hidden font-mono text-meta-sm tracking-label text-muted-foreground uppercase transition-colors hover:text-foreground sm:inline"
        >
          Recent shows
        </Link>
      </div>
      <AuthLinks />
    </header>
  )
}
