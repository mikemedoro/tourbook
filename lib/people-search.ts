import type { createClient } from "@/lib/supabase/client"
import type { Profile } from "@/types/database"

/**
 * Finding people by name or username. Shared by the header's dropdown and the
 * Find page, so both rank the same way.
 */

export type PersonResult = Pick<Profile, "id" | "username" | "display_name" | "bio">

export const PEOPLE_LIMIT = 20

/** What people type: "@mike" is how they write a username. */
export function cleanPeopleQuery(q: string) {
  return q.trim().replace(/^@/, "")
}

/**
 * Best matches first: an exact name or username, then one where the username
 * or any word of the name starts with the query, then everything else,
 * alphabetically by name.
 */
function rank(person: PersonResult, needle: string) {
  const username = person.username.toLowerCase()
  const name = person.display_name?.toLowerCase() ?? ""
  if (username === needle || name === needle) return 0
  if (username.startsWith(needle) || name.split(/\s+/).some((word) => word.startsWith(needle)))
    return 1
  return 2
}

export async function searchPeople(
  supabase: ReturnType<typeof createClient>,
  query: string,
  { excludeId, limit = PEOPLE_LIMIT }: { excludeId?: string; limit?: number } = {},
): Promise<PersonResult[]> {
  const cleaned = cleanPeopleQuery(query)
  if (!cleaned) return []

  // Two .ilike() queries rather than one .or(): .ilike() sends a single
  // URL-encoded value, while .or() splices raw text into a PostgREST filter
  // tree. Escape LIKE wildcards so "%" and "_" in the query match literally.
  const pattern = `%${cleaned.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
  const byColumn = (column: "username" | "display_name") => {
    let q = supabase
      .from("profiles")
      .select("id, username, display_name, bio")
      .ilike(column, pattern)
      .eq("is_public", true)
      .limit(limit)
    if (excludeId) q = q.neq("id", excludeId)
    return q
  }
  const [byUsername, byName] = await Promise.all([byColumn("username"), byColumn("display_name")])

  const merged = new Map<string, PersonResult>()
  for (const person of [
    ...((byUsername.data as PersonResult[] | null) ?? []),
    ...((byName.data as PersonResult[] | null) ?? []),
  ])
    merged.set(person.id, person)

  const needle = cleaned.toLowerCase()
  return [...merged.values()]
    .sort(
      (a, b) =>
        rank(a, needle) - rank(b, needle) ||
        (a.display_name || a.username).localeCompare(b.display_name || b.username),
    )
    .slice(0, limit)
}
