import type { MetadataRoute } from "next"

import { SITE_DESCRIPTION } from "@/lib/site"

/**
 * Lets Tourbook be added to a home screen. Colours match the dark page so the
 * splash screen doesn't flash white; the icon is the gold ticket mark on that
 * same background. The favicon and apple-icon files beside this one are picked up
 * by Next's file conventions and need no entry here.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tourbook",
    short_name: "Tourbook",
    description: SITE_DESCRIPTION,
    start_url: "/feed",
    display: "standalone",
    background_color: "#131211",
    theme_color: "#131211",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  }
}
