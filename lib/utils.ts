import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teach tailwind-merge the custom tokens in globals.css. Without this it reads
// text-meta as a colour and drops it whenever a text colour class follows it,
// and can't tell that two tracking or grid tokens conflict.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["meta", "meta-sm"],
      tracking: ["caps", "label", "wordmark"],
    },
    classGroups: {
      "grid-cols": [{ "grid-cols": ["setlist", "facts-3"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

function hashUsername(username: string): number {
  let hash = 0
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) & 0x7fffffff
  }
  return hash
}

/**
 * Deterministic avatar colour for a username. These are the only avatars in the
 * app, so they need to read as designed rather than as placeholders.
 *
 * A flat, muted field in OKLCH: fixed lightness and chroma, so the whole hue
 * wheel stays available for telling people apart while no avatar comes out
 * louder than the rest. Flat rather than a gradient, like a printed spot colour.
 * Off-white initials clear 5:1 at every hue.
 */
export function userAvatarColor(username: string): {
  background: string
  color: string
} {
  const hue = hashUsername(username) % 360
  return {
    background: `oklch(0.45 0.07 ${hue})`,
    color: "#f4f3ee",
  }
}

export function getInitials(displayName: string | null | undefined, username: string): string {
  return (
    displayName
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ?? username.slice(0, 2).toUpperCase()
  )
}
