import { redirect } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { UsernameForm } from "@/components/onboarding/username-form"
import { createClient } from "@/lib/supabase/server"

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
    <div className="mx-auto flex max-w-md flex-col gap-6 pt-8">
      <PageHeader
        title="Choose your username"
        description="Pick a username for your Tourbook profile. You can change it later in settings."
      />
      <UsernameForm defaultUsername={defaultUsername} />
    </div>
  )
}
