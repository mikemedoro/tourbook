/**
 * Where to send someone after they log in or sign up: the `next` parameter,
 * if it's a path on this site. Anything else (another origin, "//evil.com",
 * "/\evil.com", which browsers read as a host) is dropped, so it can't be used
 * as an open redirect.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null
  }
  return value
}

/** `/login?next=/show/123`, or just `/login` when there's nowhere to return to. */
export function withNext(path: string, next: string | null | undefined) {
  const safe = safeNextPath(next)
  return safe && safe !== "/" ? `${path}?next=${encodeURIComponent(safe)}` : path
}
