import { SiteShell } from "@/components/layout/site-shell"
import { getViewer } from "@/lib/queries/viewer"

/**
 * Readable by anyone: show pages, profiles and Discover. RLS decides what each
 * visitor can see, so a signed-out visitor gets public shows from public
 * profiles only. Signed-in visitors get the full navigation.
 */
export default async function OpenLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer()
  return <SiteShell viewer={viewer}>{children}</SiteShell>
}
