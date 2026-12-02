import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { VenueMap } from "@/components/map/venue-map"
import { ArchiveBrowser } from "@/components/profile/archive-browser"
import { FriendsDialog } from "@/components/profile/friends-dialog"
import { ProfileHeader } from "@/components/profile/profile-header"
import { ArchiveSkeleton, FriendsSkeleton } from "@/components/profile/profile-skeletons"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { archiveFacts, buildArchive } from "@/lib/archive"
import { personName } from "@/lib/format"
import {
  getArchiveRows,
  getCurrentUser,
  getFollowLists,
  getIsFollowing,
  getProfileByUsername,
} from "@/lib/queries/profile"

const SHOW_MAP = process.env.NEXT_PUBLIC_SHOW_MAP === "true"

interface Props {
  params: Promise<{ username: string }>
}

/* ---------------------------------------------------------------------------
 * Streamed sections. Each awaits only what it renders, so the archive query
 * cannot hold up the header.
 * ------------------------------------------------------------------------- */

async function FriendsSection({ profileId }: { profileId: string }) {
  const { following, followers } = await getFollowLists(profileId)
  return <FriendsDialog following={following} followers={followers} />
}

/** The collection as labelled figures along the foot of the owner's card. */
async function FiguresSection({ profileId, isOwner }: { profileId: string; isOwner: boolean }) {
  const entries = buildArchive(await getArchiveRows(profileId, isOwner))
  if (entries.length === 0) return null
  const facts = archiveFacts(entries)
  const figures = [
    { label: "Shows", value: facts.shows },
    { label: "Artists", value: facts.artists },
    { label: "Venues", value: facts.venues },
    { label: "Cities", value: facts.cities },
    ...(facts.since ? [{ label: "Since", value: facts.since, raw: true }] : []),
  ]
  return (
    <dl className="grid grid-cols-3 gap-px border-t bg-border sm:grid-cols-5">
      {figures.map((f) => (
        <div key={f.label} className="bg-card px-4 py-3.5 sm:px-6 sm:py-4">
          <dt className="type-label">{f.label}</dt>
          <dd className="mt-2 font-mono text-2xl leading-none font-bold tabular-nums sm:text-3xl">
            {"raw" in f ? f.value : f.value.toLocaleString("en-US")}
          </dd>
        </div>
      ))}
      {/* Fill the last phone row so the rules stay square */}
      {figures.length % 3 !== 0 && (
        <div
          aria-hidden="true"
          className="bg-card sm:hidden"
          style={{ gridColumn: `span ${3 - (figures.length % 3)}` }}
        />
      )}
    </dl>
  )
}

function FiguresSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-px border-t bg-border sm:grid-cols-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={`flex flex-col gap-2 bg-card px-4 py-3.5 sm:px-6 sm:py-4 ${i > 2 ? "max-sm:hidden" : ""}`}
        >
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-6 w-10 sm:h-8" />
        </div>
      ))}
    </div>
  )
}

async function ArchiveSection({ profileId, isOwner }: { profileId: string; isOwner: boolean }) {
  const rows = await getArchiveRows(profileId, isOwner)
  const entries = buildArchive(rows)

  if (entries.length === 0) {
    return (
      <div className="border-t-3 border-foreground">
        <EmptyState
          title={isOwner ? "Your Tourbook starts with one show" : "No shows yet"}
          description={
            isOwner
              ? "Log the last concert you went to. Then the one before that."
              : "Nothing logged yet. Check back after their next night out."
          }
          action={
            isOwner && (
              <Link href="/log-show" className={buttonVariants()}>
                Log a show
              </Link>
            )
          }
        />
      </div>
    )
  }

  const map = SHOW_MAP ? (
    <VenueMap
      markers={rows
        .filter((s) => s.venue_name && s.venue_city)
        .map((s) => ({
          id: s.id,
          lat: s.venue_lat ?? 0,
          lng: s.venue_lng ?? 0,
          label: s.venue_name,
          city: s.venue_city,
          state: s.venue_state ?? null,
          country: s.venue_country ?? null,
        }))}
    />
  ) : undefined

  return <ArchiveBrowser entries={entries} map={map} />
}

/* ------------------------------------------------------------------------- */

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params
  const profile = await getProfileByUsername(username)
  return { title: profile ? personName(profile) : "Profile not found" }
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params

  // Only what the header needs is awaited up front: one row by username and the
  // session. Everything heavier streams in behind a Suspense boundary.
  const [profile, currentUser] = await Promise.all([
    getProfileByUsername(username),
    getCurrentUser(),
  ])

  if (!profile) notFound()

  const isOwner = currentUser?.id === profile.id
  if (!profile.is_public && !isOwner) notFound()

  const isFollowing =
    currentUser && !isOwner ? await getIsFollowing(currentUser.id, profile.id) : false

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      <ProfileHeader
        profile={profile}
        isOwner={isOwner}
        isFollowing={isFollowing}
        currentUserId={currentUser?.id}
        figures={
          <Suspense fallback={<FiguresSkeleton />}>
            <FiguresSection profileId={profile.id} isOwner={isOwner} />
          </Suspense>
        }
      >
        <Suspense fallback={<FriendsSkeleton />}>
          <FriendsSection profileId={profile.id} />
        </Suspense>
      </ProfileHeader>

      <Suspense fallback={<ArchiveSkeleton />}>
        <ArchiveSection profileId={profile.id} isOwner={isOwner} />
      </Suspense>
    </div>
  )
}
