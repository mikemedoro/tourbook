/** The production address. Absolute URLs in metadata, the sitemap and robots.txt start here. */
export const SITE_URL = "https://gettourbook.com"

export const SITE_NAME = "Tourbook"

/** The home page's title, and the one any page without its own falls back to. */
export const SITE_TITLE = "Tourbook: log every show"

export const SITE_DESCRIPTION =
  "Log every show you’ve been to, with the setlist, your ratings, and who else was there."

/**
 * The Open Graph fields every page shares, the share image included. A page
 * that sets its own openGraph replaces the layout's whole object rather than
 * merging into it, so pages spread this in first and override what they need.
 */
export const OPEN_GRAPH = {
  siteName: SITE_NAME,
  locale: "en_US",
  images: [
    {
      url: "/og.png",
      width: 1200,
      height: 630,
      alt: "Tourbook: log every show you’ve ever been to, with the setlist, your ratings, and who else was there.",
    },
  ],
}

/** Trims text to `max` characters at a word boundary, for meta descriptions. */
export function excerpt(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const space = cut.lastIndexOf(" ")
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/, "")}…`
}
