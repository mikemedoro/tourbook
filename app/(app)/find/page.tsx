import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { SuggestedPeople } from "@/components/find/suggested-people"
import { UserSearch } from "@/components/find/user-search"
import { PageHeader } from "@/components/layout/page-header"
import { withNext } from "@/lib/next-path"
import { getSuggestedPeople } from "@/lib/queries/find"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Find people" }

interface Props {
  searchParams: Promise<{ q?: string | string[] }>
}

export default async function FindPage({ searchParams }: Props) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { q } = await searchParams
  const initialQuery = (Array.isArray(q) ? q[0] : q)?.slice(0, 100) ?? ""

  if (!user)
    redirect(
      withNext("/login", initialQuery ? `/find?q=${encodeURIComponent(initialQuery)}` : "/find"),
    )
  const { sharedNights, recent } = await getSuggestedPeople(user.id)

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <PageHeader
        title="Find people"
        description="Follow people and their shows land in your feed."
      />
      <UserSearch
        currentUserId={user.id}
        initialQuery={initialQuery}
        suggestions={<SuggestedPeople sharedNights={sharedNights} recent={recent} />}
      />
    </div>
  )
}
