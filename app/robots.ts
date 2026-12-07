import type { MetadataRoute } from "next"

import { SITE_URL } from "@/lib/site"

/**
 * Crawlers get the public side: the landing page, Discover, profiles and show
 * pages. Everything behind sign-in only redirects them to /login, so it's
 * kept out to save the crawl. The style guide isn't listed: it's crawlable so
 * crawlers can see its noindex, which a disallow would hide from them.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/feed",
        "/find",
        "/log-show",
        "/notifications",
        "/onboarding",
        "/settings",
        "/shoebox",
        "/show/*/edit",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
