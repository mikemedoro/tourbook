import { redirect } from "next/navigation"

import { MobileTabBar } from "@/components/layout/mobile-tab-bar"
import { Navbar } from "@/components/layout/navbar"
import { createClient } from "@/lib/supabase/server"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, display_name")
    .eq("id", user.id)
    .single()

  const { count: unreadNotifications } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("read", false)

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar user={profile} unreadNotifications={unreadNotifications ?? 0} />
      <main className="container mx-auto max-w-4xl flex-1 px-5 pt-14 pb-28 sm:px-6 sm:py-20">
        {children}
      </main>
      <MobileTabBar unreadNotifications={unreadNotifications ?? 0} />
    </div>
  )
}
