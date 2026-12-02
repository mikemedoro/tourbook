import type { Metadata } from "next"
import { notFound, permanentRedirect, redirect } from "next/navigation"

import { PageHeader } from "@/components/layout/page-header"
import { EditShowForm } from "@/components/shows/edit-show-form"
import { parseShowKey, showHref } from "@/lib/show-url"
import { createClient } from "@/lib/supabase/server"
import type { ShowWithRelations } from "@/types/database"

interface Props {
  params: Promise<{ id: string }>
}

export const metadata: Metadata = { title: "Edit show" }

export default async function EditShowPage({ params }: Props) {
  const { id } = await params
  const key = parseShowKey(id)
  if (!key) notFound()
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: rawShow } = await supabase
    .from("shows")
    .select("*, setlist_songs(*), show_photos(*)")
    .eq(key.column, key.value)
    .maybeSingle()

  const show = rawShow as ShowWithRelations | null

  if (!show) notFound()
  if (show.user_id !== user.id) notFound()

  // Same as the show page: old uuid links and stale slugs go to the current URL
  const href = `${showHref(show)}/edit`
  if (`/show/${id}/edit` !== href) permanentRedirect(href)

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
