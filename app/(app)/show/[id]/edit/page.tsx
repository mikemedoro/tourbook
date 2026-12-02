import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { EditShowForm } from "@/components/shows/edit-show-form"
import { createClient } from "@/lib/supabase/server"
import type { ShowWithRelations } from "@/types/database"

interface Props {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = { title: "Edit show" }

export default async function EditShowPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: rawShow } = await supabase
    .from("shows")
    .select("*, setlist_songs(*), show_photos(*)")
    .eq("id", id)
    .single()

  const show = rawShow as ShowWithRelations | null

  if (!show) notFound()
  if (show.user_id !== user.id) notFound()

  const { data: rawProfile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .single()

  const profile = rawProfile as { username: string } | null

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <PageHeader title="Edit show" />
      <EditShowForm show={show} username={profile?.username ?? ""} />
    </div>
  )
}
