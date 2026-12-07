import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { SiteShell } from "@/components/layout/site-shell"
import { getViewer } from "@/lib/queries/viewer"

// Behind sign-in, so nothing here belongs in search results
export const metadata: Metadata = { robots: { index: false, follow: false } }

/** Signed-in only: your feed, logging and editing shows, settings, alerts and Find. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer()
  if (!viewer) redirect("/login")

  return <SiteShell viewer={viewer}>{children}</SiteShell>
}
