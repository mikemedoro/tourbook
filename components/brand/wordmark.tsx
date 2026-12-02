import { cn } from "@/lib/utils"

/**
 * Typographic wordmark, no container: heavy mono caps, widely spaced, like the
 * header of a crew day sheet.
 */
export function Wordmark({
  className,
  size = "default",
}: {
  className?: string
  size?: "default" | "lg"
}) {
  return (
    <span
      className={cn(
        "font-mono font-extrabold tracking-wordmark text-foreground uppercase",
        size === "lg" ? "text-lg" : "text-sm",
        className,
      )}
    >
      Tourbook
    </span>
  )
}
