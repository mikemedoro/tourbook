import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthSheet } from "@/components/auth/auth-sheet"
import { UsernameForm } from "@/components/onboarding/username-form"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Pick a username" }

export default async function OnboardingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .single()

  // Already has a clean username — nothing to do
  if (profile && !/_[0-9a-f]{8}$/i.test(profile.username)) {
    redirect("/feed")
  }

  // Strip the hash suffix to use as a sensible default
  const defaultUsername = profile?.username.replace(/_[0-9a-f]{8}$/i, "") ?? ""

  return (
    <div className="mx-auto w-full max-w-md pt-8">
      <AuthSheet
        label="Last step"
        title="Pick a username"
        description="It’s your profile’s address, so pick a good one. You can change it later in Settings."
      >
        <UsernameForm defaultUsername={defaultUsername} />
      </AuthSheet>
    </div>
  )
}
