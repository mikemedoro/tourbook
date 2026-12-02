/**
 * How two logs of the same night are matched on venue. Manual entries vary in
 * case and stray spaces, so names are compared folded: trimmed, inner runs of
 * whitespace collapsed, lowercased. The feed's "were there too" line and the
 * show page's "Also there" both use this, so they always agree.
 */
export function sameVenueName(a: string, b: string) {
  return foldVenueName(a) === foldVenueName(b)
}

export function foldVenueName(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase()
}

/**
 * An ILIKE pattern that finds every stored name that could fold to the same
 * name: its words in order, anything between and around them. It over-matches
 * on purpose ("Brooklyn Steel Annex"); callers filter exactly with
 * sameVenueName. LIKE wildcards in the name are escaped, and PostgREST's "*"
 * wildcard becomes "_" (any one character), which the exact filter then checks.
 */
export function venueNamePattern(name: string) {
  const words = foldVenueName(name)
    .split(" ")
    .filter(Boolean)
    .map((w) => w.replace(/[\\%_]/g, (c) => `\\${c}`).replace(/\*/g, "_"))
  return `%${words.join("%")}%`
}
