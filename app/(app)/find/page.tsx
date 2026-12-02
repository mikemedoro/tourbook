import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { UserSearch } from "@/components/find/user-search"
import { PageHeader } from "@/components/layout/page-header"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Find people" }

export default async function FindPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader
        title="Find people"
        description="Follow people to see their shows in your feed."
      />
      <UserSearch currentUserId={user.id} />
    </div>
  )
}
