import type { Metadata, Viewport } from "next"
import { Instrument_Sans, Instrument_Serif, Martian_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"

import "./globals.css"

import { TimezoneCookie } from "@/components/layout/timezone-cookie"
import { Toaster } from "@/components/ui/sonner"
import { OPEN_GRAPH, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site"
import { cn } from "@/lib/utils"

// UI and body text
const instrumentSans = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-instrument-sans",
})

// Memories: notes and captions the user wrote, and nothing else
const instrumentSerif = Instrument_Serif({
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
})

// The crew-sheet voice: headliners and titles on the condensed (wdth 75) cut,
// labels, dates and counts at normal width
const martianMono = Martian_Mono({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-martian-mono",
})

export const viewport: Viewport = {
  themeColor: "#131211",
  colorScheme: "dark",
}

export const metadata: Metadata = {
  // Turns the relative URLs below and on each page into absolute ones
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s · Tourbook" },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // No url or title: they're per page
  openGraph: { ...OPEN_GRAPH, type: "website" },
  twitter: { card: "summary_large_image" },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={cn(
        // Dark is the only theme. The class keeps component dark: variants on.
        "dark",
        "h-full",
        "antialiased",
        "font-sans",
        instrumentSans.variable,
        instrumentSerif.variable,
        martianMono.variable,
      )}
    >
      <body className="min-h-full bg-page text-foreground">
        {children}
        <Toaster />
        <TimezoneCookie />
        <Analytics />
      </body>
    </html>
  )
}
