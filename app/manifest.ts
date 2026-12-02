import type { MetadataRoute } from "next"

/**
 * Lets Tourbook be added to a home screen. Colours match the dark page so the
 * splash screen doesn't flash white; the icon is the ticket mark on that same
 * background. The favicon and apple-icon files beside this one are picked up
 * by Next's file conventions and need no entry here.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tourbook",
    short_name: "Tourbook",
    description:
      "Log every show you’ve been to, with the setlist, your ratings, and who else was there.",
    start_url: "/feed",
    display: "standalone",
    background_color: "#131211",
    theme_color: "#131211",
    icons: [{ src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  }
}
