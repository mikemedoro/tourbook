import type { Metadata } from "next"
import Link from "next/link"

import { PageHeader } from "@/components/layout/page-header"
import { ShoeboxBoard } from "@/components/shoebox/shoebox-board"
import { buttonVariants } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { buildArchive } from "@/lib/archive"
import { getArchiveRows } from "@/lib/queries/profile"
import { getViewer } from "@/lib/queries/viewer"
import { toTicket } from "@/lib/ticket"

export const metadata: Metadata = { title: "Shoebox" }

/** Every show you've logged as a ticket stub, tossed in a box to dig through. */
export default async function ShoeboxPage() {
  // The (app) layout has already required a viewer; this is the cached copy
  const viewer = (await getViewer())!
  const rows = await getArchiveRows(viewer.id, true)
  const tickets = buildArchive(rows).map(toTicket)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Shoebox"
        description="Every show you’ve logged, as a stub. Dig through ’em."
      />
      {tickets.length === 0 ? (
        <EmptyState
          title="Empty box"
          description="Log a show and its stub lands in here."
          action={
            <Link href="/log-show" className={buttonVariants()}>
              Log a show
            </Link>
          }
        />
      ) : (
        <ShoeboxBoard tickets={tickets} />
      )}
    </div>
  )
}
