import * as React from "react"

import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  description?: React.ReactNode
  /** Primary action for the page, rendered right-aligned on the title row. */
  action?: React.ReactNode
  /** Auth and onboarding screens are single-column and centred. */
  align?: "start" | "center"
  className?: string
}

/**
 * One heading treatment for every app route: the title in condensed mono caps,
 * like the header block of a day sheet. Smaller than a headliner, so the artist
 * names on the page below stay the loudest thing.
 */
export function PageHeader({
  title,
  description,
  action,
  align = "start",
  className,
}: PageHeaderProps) {
  const centered = align === "center"

  return (
    <div
      className={cn(
        "flex gap-4",
        centered ? "flex-col items-center" : "items-start justify-between",
        className,
      )}
    >
      <div className={cn("flex min-w-0 flex-col gap-2", centered && "items-center text-center")}>
        <h1 className="type-title text-3xl sm:text-4xl">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
