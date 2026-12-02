"use client"

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { Loader2, Search } from "lucide-react"

import { FollowButton } from "@/components/follows/follow-button"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ListHead } from "@/components/ui/list-head"
import { UserRow } from "@/components/users/user-row"
import {
  cleanPeopleQuery,
  PEOPLE_LIMIT,
  searchPeople,
  type PersonResult,
} from "@/lib/people-search"
import { createClient } from "@/lib/supabase/client"

interface UserSearchProps {
  currentUserId: string
  /** From ?q=, when the header search sends someone here with Enter. */
  initialQuery?: string
  /** Shown while the field is empty: people to follow before anyone searches. */
  suggestions?: ReactNode
}

export function UserSearch({ currentUserId, initialQuery = "", suggestions }: UserSearchProps) {
  // One client for the component's life, so it can sit in hook dependencies
  const [supabase] = useState(createClient)
  const [query, setQuery] = useState(initialQuery)
  const [results, setResults] = useState<PersonResult[]>([])
  const [following, setFollowing] = useState<Set<string>>(new Set())
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  // Only the latest search may set results; a slow earlier one is dropped
  const latest = useRef(0)

  // Load existing follows on mount
  useEffect(() => {
    supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", currentUserId)
      .then(({ data }) => {
        if (data)
          setFollowing(new Set((data as { following_id: string }[]).map((r) => r.following_id)))
      })
  }, [supabase, currentUserId])

  const search = useCallback(
    async (q: string) => {
      const request = ++latest.current
      if (!cleanPeopleQuery(q)) {
        setResults([])
        setSearched(false)
        setLoading(false)
        return
      }
      setLoading(true)
      const people = await searchPeople(supabase, q, { excludeId: currentUserId })
      if (request !== latest.current) return
      setResults(people)
      setSearched(true)
      setLoading(false)
    },
    [supabase, currentUserId],
  )

  // Debounce search, and keep ?q= in step so a reload or Back returns here
  useEffect(() => {
    const timer = setTimeout(() => {
      search(query)
      const url = new URL(window.location.href)
      const q = query.trim()
      if (q) url.searchParams.set("q", q)
      else url.searchParams.delete("q")
      window.history.replaceState(window.history.state, "", url)
    }, 300)
    return () => clearTimeout(timer)
  }, [query, search])

  // FollowButton owns the mutation and its own optimistic state; this set only
  // seeds each row and is kept current so re-running a search stays accurate.
  function syncFollowing(userId: string, isFollowing: boolean) {
    setFollowing((prev) => {
      const next = new Set(prev)
      if (isFollowing) next.add(userId)
      else next.delete(userId)
      return next
    })
  }

  const trimmed = query.trim()

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <Label htmlFor="find-people">Name or username</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="find-people"
            type="search"
            className="pl-9"
            placeholder="Search by name or username…"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          {loading && (
            <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
      </div>

      {!trimmed && suggestions}

      {searched && trimmed && results.length === 0 && (
        <div className="border border-dashed border-rule">
          <EmptyState
            title="No matches"
            description={`No public profile has a name or username like “${trimmed}”. Check the spelling, or try part of it.`}
          />
        </div>
      )}

      {trimmed && results.length > 0 && (
        <section aria-labelledby="find-results">
          <ListHead
            id="find-results"
            title="People"
            aside={`${results.length}${results.length === PEOPLE_LIMIT ? "+" : ""} ${results.length === 1 ? "match" : "matches"}`}
          />
          <ul className="divide-y border-b">
            {results.map((user) => (
              <li key={user.id}>
                <UserRow
                  className="px-0"
                  username={user.username}
                  displayName={user.display_name}
                  secondary={user.bio}
                  action={
                    <FollowButton
                      targetUserId={user.id}
                      username={user.username}
                      initialFollowing={following.has(user.id)}
                      onChange={(next) => syncFollowing(user.id, next)}
                    />
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
