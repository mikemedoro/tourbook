"use client"

import { useCallback, useEffect, useState } from "react"
import { Loader2, Search } from "lucide-react"

import { FollowButton } from "@/components/follows/follow-button"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ListHead } from "@/components/ui/list-head"
import { UserRow } from "@/components/users/user-row"
import { createClient } from "@/lib/supabase/client"

interface UserResult {
  id: string
  username: string
  display_name: string | null
  bio: string | null
}

interface UserSearchProps {
  currentUserId: string
}

export function UserSearch({ currentUserId }: UserSearchProps) {
  // One client for the component's life, so it can sit in hook dependencies
  const [supabase] = useState(createClient)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<UserResult[]>([])
  const [following, setFollowing] = useState<Set<string>>(new Set())
  const [searched, setSearched] = useState(false)
  const [loading, setLoading] = useState(false)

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
      const trimmed = q.trim()
      if (!trimmed) {
        setResults([])
        setSearched(false)
        return
      }
      setLoading(true)
      // .ilike() sends one URL-encoded value, unlike .or() which splices raw
      // text into a PostgREST filter tree. Escape LIKE wildcards so "%" and "_"
      // in the query match literally.
      const pattern = trimmed.replace(/[\\%_]/g, (c) => `\\${c}`)
      const { data } = await supabase
        .from("profiles")
        .select("id, username, display_name, bio")
        .ilike("username", `%${pattern}%`)
        .eq("is_public", true)
        .neq("id", currentUserId)
        .limit(20)

      setResults((data as UserResult[]) ?? [])
      setSearched(true)
      setLoading(false)
    },
    [supabase, currentUserId],
  )

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => search(query), 300)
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
        <Label htmlFor="find-username">Username</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="find-username"
            type="search"
            className="pl-9"
            placeholder="Search by username…"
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

      {searched && results.length === 0 && (
        <div className="border border-dashed border-rule">
          <EmptyState
            title="No matches"
            description={`No public profile has a username like “${trimmed}”. Check the spelling, or try part of it.`}
          />
        </div>
      )}

      {results.length > 0 && (
        <section aria-labelledby="find-results">
          <ListHead
            id="find-results"
            title="People"
            aside={`${results.length}${results.length === 20 ? "+" : ""} ${results.length === 1 ? "match" : "matches"}`}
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
