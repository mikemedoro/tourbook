import { redirect } from "next/navigation"

import { SiteShell } from "@/components/layout/site-shell"
import { getViewer } from "@/lib/queries/viewer"

/** Signed-in only: your feed, logging and editing shows, settings, alerts and Find. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer()
  if (!viewer) redirect("/login")

  return <SiteShell viewer={viewer}>{children}</SiteShell>
}
