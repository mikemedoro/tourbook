import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { LogShowForm } from "@/components/shows/log-show-form"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Log a show" }

export default async function LogShowPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <PageHeader
        title="Log a show"
        description="Search the artist, pick the night, and the setlist fills itself in."
      />
      <LogShowForm userId={user.id} />
    </div>
  )
}
