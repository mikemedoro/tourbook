import type { MetadataRoute } from "next"
import { createServerClient } from "@supabase/ssr"

import { SITE_URL } from "@/lib/site"
import type { Database } from "@/types/database"

/** The API returns at most this many rows a request, so longer lists come in pages. */
const PAGE = 1000

/**
 * Every row of a query, a page at a time. A failed page throws rather than
 * returning what it has, so a regeneration that fails keeps the last good
 * sitemap instead of caching a short one for an hour.
 */
async function everyRow<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE) return rows
  }
}

/** Rebuilt at most once an hour, so a crawler hitting it doesn't query every time. */
export const revalidate = 3600

/**
 * The landing page, Discover and every public profile. The query runs with no
 * session on purpose, so RLS answers as it would for a stranger, whoever
 * happens to request the file.
 *
 * Show pages are left out on purpose. Most are a setlist that setlist.fm
 * already ranks for, so listing them adds thin pages rather than traffic, and
 * putting someone's diary in front of search engines goes further than a
 * public profile promises. They're still crawlable through profiles and
 * Discover; this just doesn't push them.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => [], setAll: () => {} } },
  )

  const profiles = await everyRow((from, to) =>
    supabase.from("profiles").select("username").order("username").range(from, to),
  )

  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/discover`, changeFrequency: "hourly", priority: 0.8 },
    ...profiles.map((p) => ({
      url: `${SITE_URL}/profile/${p.username}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ]
}
