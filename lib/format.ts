import type { Show } from "@/types/database"

/**
 * show_date is a calendar date with no time zone. Parsing it at noon keeps it on
 * the same day wherever the server or browser happens to be.
 */
export function parseShowDate(showDate: string) {
  return new Date(`${showDate}T12:00:00`)
}

/** "Thu, Mar 14, 2024": the one date format for a show, wherever it's a headline fact. */
export function formatShowDateLong(showDate: string) {
  return parseShowDate(showDate).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/** "Brooklyn, NY, United States". Empty parts are skipped. */
export function formatPlace(show: Pick<Show, "venue_city" | "venue_state" | "venue_country">) {
  return [show.venue_city, show.venue_state, show.venue_country]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ")
}

/** "Maya R." or "@maya_r" when there is no display name. */
export function personName(profile: { username: string; display_name: string | null }) {
  return profile.display_name?.trim() || `@${profile.username}`
}

/**
 * Today as a show_date string (YYYY-MM-DD) in the viewer's own time zone, so a
 * show from tonight is never "in the future" for someone west of UTC.
 */
export function todayShowDate() {
  const now = new Date()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${now.getFullYear()}-${m}-${d}`
}
