import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Mono caps over a control. Pass as="span" to head a group that has no single
 * control to point at (a picker, a list), so it looks the same without being a
 * <label> for nothing.
 */
function Label({
  as: Tag = "label",
  className,
  ...props
}: React.ComponentProps<"label"> & { as?: "label" | "span" }) {
  return (
    <Tag
      data-slot="label"
      className={cn(
        "flex items-center gap-2 font-mono text-meta-sm leading-none font-medium tracking-label text-muted-foreground uppercase select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  )
}

export { Label }
