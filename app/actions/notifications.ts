"use server"

import { createClient } from "@/lib/supabase/server"

/** Marks every unread notification for the signed-in user as read. */
export async function markNotificationsRead() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return
  await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", user.id)
    .eq("read", false)
}
