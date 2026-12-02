"use server"

import { revalidatePath } from "next/cache"

import { createClient } from "@/lib/supabase/server"

type ActionResult = { ok: true } | { ok: false; error: string }

async function getUserOrFail() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, user: null as null }
  return { supabase, user }
}

export async function followUser(targetUserId: string): Promise<ActionResult> {
  const { supabase, user } = await getUserOrFail()
  if (!user) return { ok: false, error: "Log in to follow people." }
  if (user.id === targetUserId)
    return { ok: false, error: "You can’t follow yourself. Nice try, though." }

  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: user.id, following_id: targetUserId })

  if (error) {
    console.error("Follow update failed:", error)
    return { ok: false, error: "Couldn’t update that follow. Try again." }
  }

  revalidatePath("/notifications")
  return { ok: true }
}

export async function unfollowUser(targetUserId: string): Promise<ActionResult> {
  const { supabase, user } = await getUserOrFail()
  if (!user) return { ok: false, error: "Log in to follow people." }

  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", targetUserId)

  if (error) {
    console.error("Follow update failed:", error)
    return { ok: false, error: "Couldn’t update that follow. Try again." }
  }

  return { ok: true }
}
