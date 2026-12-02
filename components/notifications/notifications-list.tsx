"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { formatDistanceToNow } from "date-fns"

import { markNotificationsRead } from "@/app/actions/notifications"
import { FollowButton } from "@/components/follows/follow-button"
import { EmptyState } from "@/components/ui/empty-state"
import { ListHead } from "@/components/ui/list-head"
import { UserRow } from "@/components/users/user-row"

type NotificationItem = {
  id: string
  type: string
  read: boolean
  created_at: string
  actor: {
    id: string
    username: string
    display_name: string | null
  }
  isFollowingBack: boolean
}

interface NotificationsListProps {
  notifications: NotificationItem[]
}

export function NotificationsList({ notifications }: NotificationsListProps) {
  const router = useRouter()
  const [following] = useState<Set<string>>(
    new Set(notifications.filter((n) => n.isFollowingBack).map((n) => n.actor.id)),
  )
  const [unreadOnOpen] = useState<Set<string>>(
    new Set(notifications.filter((n) => !n.read).map((n) => n.id)),
  )

  // Mark all unread as read on mount
  useEffect(() => {
    const hasUnread = notifications.some((n) => !n.read)
    if (!hasUnread) return
    markNotificationsRead().then(() => router.refresh())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (notifications.length === 0) {
    return (
      <div className="border border-dashed border-rule">
        <EmptyState title="Nothing yet" description="When someone follows you, it shows up here." />
      </div>
    )
  }

  // Split on what was unread when the page opened. Marking them read refreshes
  // the data, and the rows shouldn't jump between groups while you read them.
  const fresh = notifications.filter((n) => unreadOnOpen.has(n.id))
  const earlier = notifications.filter((n) => !unreadOnOpen.has(n.id))

  return (
    <div className="flex flex-col gap-12">
      {[
        { id: "new", title: "New", items: fresh },
        { id: "earlier", title: fresh.length > 0 ? "Earlier" : "All", items: earlier },
      ]
        .filter((g) => g.items.length > 0)
        .map((g) => (
          <section key={g.id} aria-labelledby={`notifications-${g.id}`}>
            <ListHead id={`notifications-${g.id}`} title={g.title} aside={g.items.length} />
            <ul className="divide-y border-b">
              {g.items.map((n) => (
                <li key={n.id}>
                  <UserRow
                    className="px-0"
                    username={n.actor.username}
                    displayName={n.actor.display_name}
                    unread={unreadOnOpen.has(n.id)}
                    primary={
                      <>
                        <Link
                          href={`/profile/${n.actor.username}`}
                          className="font-semibold hover:text-signal"
                        >
                          {n.actor.display_name?.trim() || `@${n.actor.username}`}
                        </Link>{" "}
                        <span className="text-muted-foreground">followed you</span>
                      </>
                    }
                    meta={formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                    action={
                      <FollowButton
                        targetUserId={n.actor.id}
                        username={n.actor.username}
                        initialFollowing={following.has(n.actor.id)}
                        followLabel="Follow back"
                      />
                    }
                  />
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  )
}
