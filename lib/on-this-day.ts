/**
 * "On this day": shows from today's date in earlier years. Dates are
 * yyyy-MM-dd strings throughout; the only time zone involved is the viewer's,
 * used once to decide what today is.
 */

export type Anniversary = {
  href: string
  /** yyyy-MM-dd */
  date: string
  artist: string
  venue: string
  city: string
}

function isLeapYear(year: number) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/** A show from `today`'s month and day in an earlier year. Feb 29 shows come round on Feb 28 in other years. */
export function isAnniversary(showDate: string, today: string) {
  const year = Number(today.slice(0, 4))
  if (Number(showDate.slice(0, 4)) >= year) return false
  const showMd = showDate.slice(5)
  const todayMd = today.slice(5)
  if (showMd === todayMd) return true
  return showMd === "02-29" && todayMd === "02-28" && !isLeapYear(year)
}

/** The cookie holding the browser's time zone (components/layout/timezone-cookie.tsx). */
export const TZ_COOKIE = "tz"

/**
 * Today as yyyy-MM-dd in the viewer's time zone. Without one (a first visit,
 * before the cookie is set) or with one Intl doesn't know, the server's own.
 */
export function todayIn(timeZone: string | undefined) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date())
  } catch {
    return new Intl.DateTimeFormat("en-CA").format(new Date())
  }
}

export function yearsAgo(showDate: string, today: string) {
  const n = Number(today.slice(0, 4)) - Number(showDate.slice(0, 4))
  return n === 1 ? "1 year ago" : `${n} years ago`
}
