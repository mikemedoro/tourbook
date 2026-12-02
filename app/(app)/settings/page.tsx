import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { EditProfileForm } from "@/components/profile/edit-profile-form"
import { createClient } from "@/lib/supabase/server"
import type { Profile } from "@/types/database"

export const metadata: Metadata = { title: "Edit profile" }

export default async function SettingsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: rawProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single()

  const profile = rawProfile as Profile | null
  if (!profile) redirect("/login")

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader
        title="Edit profile"
        description="How you show up to everyone else on Tourbook."
      />
      <EditProfileForm profile={profile} />
    </div>
  )
}
