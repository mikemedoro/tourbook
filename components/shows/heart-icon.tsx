import type { SVGProps } from "react"

import { cn } from "@/lib/utils"

interface HeartIconProps extends SVGProps<SVGSVGElement> {
  /** Solid for a highlighted song, a hairline outline for one that could be. */
  filled?: boolean
}

/**
 * The highlight mark: a liked-song heart with round lobes, a sharp notch and a
 * pointed tip. Drawn rather than taken from lucide, whose rounded strokes blur
 * into a blob when filled at text size.
 */
export function HeartIcon({ filled = false, className, ...props }: HeartIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={1.5}
      strokeLinejoin="miter"
      className={cn("shrink-0", className)}
      {...props}
    >
      <path d="M12 21C8.6 18.1 3 14 3 8.75a4.75 4.75 0 0 1 9-2.15a4.75 4.75 0 0 1 9 2.15C21 14 15.4 18.1 12 21Z" />
    </svg>
  )
}
