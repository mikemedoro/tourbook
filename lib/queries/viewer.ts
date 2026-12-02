import { cache } from "react"

import { createClient } from "@/lib/supabase/server"

export type Viewer = {
  id: string
  username: string | null
  displayName: string | null
  unreadNotifications: number
}

/**
 * Who is looking, for the site chrome: null when signed out. Shared by the
 * signed-in-only (app) layout and the public (open) layout, so both draw the
 * same navigation for a signed-in visitor.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const [{ data: profile }, { count }] = await Promise.all([
    supabase.from("profiles").select("username, display_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("read", false),
  ])

  return {
    id: user.id,
    username: profile?.username ?? null,
    displayName: profile?.display_name ?? null,
    unreadNotifications: count ?? 0,
  }
})
