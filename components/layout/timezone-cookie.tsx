"use client"

import { useEffect } from "react"

import { TZ_COOKIE } from "@/lib/on-this-day"

/**
 * Tells the server the browser's time zone, so pages that depend on today's
 * date (the feed's "On this day") can be drawn on the server for the right
 * day, rather than corrected in the browser after they've painted.
 */
export function TimezoneCookie() {
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (!zone || document.cookie.includes(`${TZ_COOKIE}=${encodeURIComponent(zone)}`)) return
    document.cookie = `${TZ_COOKIE}=${encodeURIComponent(zone)}; path=/; max-age=31536000; samesite=lax`
  }, [])
  return null
}
