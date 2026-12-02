"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"

import { FollowButton } from "@/components/follows/follow-button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { Frame } from "@/components/ui/frame"
import { getInitials, userAvatarColor } from "@/lib/utils"
import type { Profile } from "@/types/database"

interface ProfileHeaderProps {
  profile: Profile
  isOwner: boolean
  isFollowing: boolean
  currentUserId?: string
  /** Rendered under the bio, in the name column: the follow counts. */
  children?: React.ReactNode
  /** The collection as labelled figures, ruled along the foot of the card. */
  figures?: React.ReactNode
}

/**
 * The archive owner's card: a framed sheet with who they are, then the
 * collection as labelled figures along the foot.
 */
export function ProfileHeader({
  profile,
  isOwner,
  isFollowing,
  currentUserId,
  children,
  figures,
}: ProfileHeaderProps) {
  const router = useRouter()
  const initials = getInitials(profile.display_name, profile.username)
  const nameClass = "type-headliner text-3xl sm:text-5xl"

  return (
    <Frame aria-label="Profile">
      <div className="flex flex-col gap-5 p-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-6">
        <div className="flex min-w-0 items-start gap-4 sm:gap-6">
          <Avatar className="size-14 sm:size-18">
            <AvatarFallback
              className="text-lg sm:text-xl"
              style={userAvatarColor(profile.username)}
            >
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <h1 className={nameClass}>{profile.display_name || `@${profile.username}`}</h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {profile.display_name && <p className="type-label">@{profile.username}</p>}
              {!profile.is_public && (
                <span className="border border-rule px-1.5 font-mono text-meta-sm tracking-caps uppercase">
                  Private
                </span>
              )}
            </div>
            {profile.bio && <p className="mt-3 max-w-prose">{profile.bio}</p>}
            {children && <div className="mt-3">{children}</div>}
          </div>
        </div>

        <div className="shrink-0">
          {isOwner ? (
            <Link href="/settings" className={buttonVariants({ variant: "outline" })}>
              Edit profile
            </Link>
          ) : (
            <FollowButton
              targetUserId={profile.id}
              username={profile.username}
              initialFollowing={isFollowing}
              onRequireAuth={currentUserId ? undefined : () => router.push("/login")}
            />
          )}
        </div>
      </div>
      {figures}
    </Frame>
  )
}
