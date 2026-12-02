import Link from "next/link"
import * as React from "react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn, getInitials, userAvatarColor } from "@/lib/utils"

interface UserRowProps {
  username: string
  displayName?: string | null
  /**
   * Primary line. Defaults to the name, linked to the profile, with the
   * @handle under it in mono.
   */
  primary?: React.ReactNode
  /** Secondary line of prose, e.g. a bio. */
  secondary?: React.ReactNode
  /** Secondary line of metadata, e.g. a timestamp. Set in mono caps. */
  meta?: React.ReactNode
  action?: React.ReactNode
  /** Mark the row as new: "New" in the signal colour ahead of the meta line. */
  unread?: boolean
  className?: string
}

/**
 * One row for a person: search results, notifications, the friends dialog.
 * The avatar and name link to the profile rather than the whole row, so an
 * action button can live in the row without nesting interactives.
 */
export function UserRow({
  username,
  displayName,
  primary,
  secondary,
  meta,
  action,
  unread,
  className,
}: UserRowProps) {
  const href = `/profile/${username}`
  const name = displayName?.trim()

  return (
    <div className={cn("flex items-center gap-3 px-5 py-4", className)}>
      <Link href={href} className="shrink-0" tabIndex={-1} aria-hidden="true">
        <Avatar className="size-10">
          <AvatarFallback style={userAvatarColor(username)}>
            {getInitials(displayName, username)}
          </AvatarFallback>
        </Avatar>
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {/* A name truncates; a sentence like "Dana followed you" wraps instead */}
        <div className={primary ? "leading-snug" : "truncate"}>
          {primary ?? (
            <Link href={href} className="font-semibold hover:text-signal">
              {name || `@${username}`}
            </Link>
          )}
        </div>
        {!primary && name && (
          <div className="truncate font-mono text-meta text-label">@{username}</div>
        )}
        {secondary && <div className="truncate text-sm text-muted-foreground">{secondary}</div>}
        {(meta || unread) && (
          <div className="truncate font-mono text-meta-sm tracking-label text-label uppercase">
            {unread && <span className="font-semibold text-signal">New</span>}
            {unread && meta && " · "}
            {meta}
          </div>
        )}
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
