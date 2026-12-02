"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Bell, LogOut, PlusCircle, Search, Settings, User } from "lucide-react"
import { toast } from "sonner"

import { Wordmark } from "@/components/brand/wordmark"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { createClient } from "@/lib/supabase/client"
import { cn, getInitials, userAvatarGradient } from "@/lib/utils"

interface NavbarProps {
  user: {
    username: string
    display_name: string | null
  } | null
  unreadNotifications?: number
}

export function Navbar({ user, unreadNotifications = 0 }: NavbarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()

  async function handleSignOut() {
    await supabase.auth.signOut()
    toast.success("Signed out")
    router.push("/")
    router.refresh()
  }

  const initials = user ? getInitials(user.display_name, user.username) : undefined

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-background/95 px-5 py-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-5">
        <Link href="/feed" aria-label="Tourbook home" className="shrink-0">
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-4 sm:flex">
          {[{ href: "/feed", label: "Feed" }].map((item) => {
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "font-mono text-[11px] tracking-[0.12em] uppercase transition-colors",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center sm:flex">
          <Link
            href="/find"
            aria-label="Find people"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
            title="Find people"
          >
            <Search className="h-4 w-4" />
          </Link>
          <Link
            href="/notifications"
            aria-label={
              unreadNotifications > 0
                ? `Notifications (${unreadNotifications} unread)`
                : "Notifications"
            }
            className={buttonVariants({ variant: "ghost", size: "sm" })}
            title="Notifications"
          >
            <span className="relative">
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-2 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-0.5 text-[10px] leading-none text-white">
                  {unreadNotifications > 9 ? "9+" : unreadNotifications}
                </span>
              )}
            </span>
          </Link>
        </div>
        <Link
          href="/log-show"
          className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}
        >
          <PlusCircle className="h-4 w-4 sm:mr-1.5" />
          <span className="max-sm:sr-only">Log show</span>
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger className="rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
            <Avatar className="h-8 w-8">
              <AvatarFallback
                className="text-xs"
                style={user ? userAvatarGradient(user.username) : undefined}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem render={<Link href={`/profile/${user?.username}`} />}>
              <User className="mr-2 h-4 w-4" />
              My profile
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/settings" />}>
              <Settings className="mr-2 h-4 w-4" />
              Edit profile
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
