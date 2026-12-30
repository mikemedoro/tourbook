import { cn } from "@/lib/utils"

/** The ticket stub's outline, perforation and printed lines, in a 64-unit box. */
function TicketPaths() {
  return (
    <>
      <path d="M8 16H56V26a6 6 0 0 0 0 12V48H8V38a6 6 0 0 0 0-12Z" />
      <path d="M22 20.5V44" strokeDasharray="0 4.7" />
      <path d="M30 25H48M30 32H37M30 39H41" />
    </>
  )
}

/**
 * The ticket stub on its own, without the wordmark: for a spot where the full
 * logo would repeat the header above it. Decorative, so hidden from screen
 * readers; size it with a height class.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="6 14 52 36"
      aria-hidden="true"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("h-9 w-auto shrink-0 stroke-signal", className)}
    >
      <TicketPaths />
    </svg>
  )
}

/**
 * The full logo: the ticket stub beside "Tourbook", a heavy "Tour" in ink and a
 * light "book" in grey. Drawn from public/brand/tourbook-logo-dark-bg.svg with
 * the colours swapped for tokens (signal, foreground, muted-foreground), so it
 * follows the palette, and the viewBox cropped to the artwork so its height is
 * the logo's height.
 *
 * At header size the master's hairline stroke falls near a pixel, so the
 * ticket is drawn a little heavier, with the perforation dots spaced to match.
 */
export function Logo({
  className,
  size = "default",
}: {
  className?: string
  size?: "default" | "lg"
}) {
  return (
    <svg
      viewBox="8.5 18.5 322 43"
      role="img"
      aria-label="Tourbook"
      className={cn("w-auto shrink-0", size === "lg" ? "h-7" : "h-5", className)}
    >
      <g
        transform="scale(1.25)"
        fill="none"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-signal"
      >
        <TicketPaths />
      </g>
      <path
        className="fill-foreground"
        d="M111.86 58.2V28.04H101.25V21.8H129.33V28.04H118.72V58.2ZM144.93 58.93Q141.08 58.93 138.01 57.37Q134.94 55.81 133.18 52.84Q131.41 49.88 131.41 45.72V44.89Q131.41 40.73 133.18 37.76Q134.94 34.8 138.01 33.24Q141.08 31.68 144.93 31.68Q148.78 31.68 151.84 33.24Q154.91 34.8 156.68 37.76Q158.45 40.73 158.45 44.89V45.72Q158.45 49.88 156.68 52.84Q154.91 55.81 151.84 57.37Q148.78 58.93 144.93 58.93ZM144.93 53.1Q147.94 53.1 149.92 51.15Q151.9 49.2 151.9 45.56V45.04Q151.9 41.4 149.95 39.45Q148 37.5 144.93 37.5Q141.91 37.5 139.94 39.45Q137.96 41.4 137.96 45.04V45.56Q137.96 49.2 139.94 51.15Q141.91 53.1 144.93 53.1ZM172.75 58.62Q169.73 58.62 167.47 57.24Q165.21 55.86 163.96 53.42Q162.71 50.97 162.71 47.8V32.41H169.26V47.28Q169.26 50.19 170.69 51.65Q172.12 53.1 174.78 53.1Q177.79 53.1 179.46 51.1Q181.12 49.1 181.12 45.51V32.41H187.67V58.2H181.22V54.82H180.29Q179.66 56.12 177.95 57.37Q176.23 58.62 172.75 58.62ZM193.39 58.2V32.41H199.84V35.32H200.78Q201.35 33.76 202.67 33.03Q204 32.3 205.77 32.3H208.89V38.13H205.66Q203.17 38.13 201.56 39.45Q199.94 40.78 199.94 43.54V58.2Z"
      />
      <path
        className="fill-muted-foreground"
        d="M227.19 58.93Q223.24 58.93 221.03 57.42Q218.82 55.91 217.83 53.99H217.1V58.2H213.1V21.8H217.21V36.78H217.94Q218.56 35.58 219.7 34.51Q220.85 33.45 222.69 32.75Q224.54 32.04 227.19 32.04Q230.52 32.04 233.25 33.63Q235.98 35.22 237.59 38.15Q239.2 41.09 239.2 45.15V45.82Q239.2 49.88 237.57 52.84Q235.93 55.81 233.2 57.37Q230.47 58.93 227.19 58.93ZM226.1 55.29Q230.05 55.29 232.52 52.77Q234.99 50.24 234.99 45.72V45.25Q234.99 40.73 232.52 38.21Q230.05 35.68 226.1 35.68Q222.2 35.68 219.68 38.21Q217.16 40.73 217.16 45.25V45.72Q217.16 50.24 219.68 52.77Q222.2 55.29 226.1 55.29ZM256.78 58.93Q252.93 58.93 249.99 57.32Q247.06 55.7 245.42 52.77Q243.78 49.83 243.78 45.82V45.15Q243.78 41.2 245.42 38.23Q247.06 35.27 249.99 33.66Q252.93 32.04 256.78 32.04Q260.63 32.04 263.57 33.66Q266.5 35.27 268.14 38.23Q269.78 41.2 269.78 45.15V45.82Q269.78 49.83 268.14 52.77Q266.5 55.7 263.57 57.32Q260.63 58.93 256.78 58.93ZM256.78 55.24Q260.84 55.24 263.25 52.66Q265.67 50.09 265.67 45.72V45.25Q265.67 40.88 263.25 38.31Q260.84 35.74 256.78 35.74Q252.78 35.74 250.33 38.31Q247.89 40.88 247.89 45.25V45.72Q247.89 50.09 250.33 52.66Q252.78 55.24 256.78 55.24ZM287.36 58.93Q283.51 58.93 280.57 57.32Q277.63 55.7 275.99 52.77Q274.36 49.83 274.36 45.82V45.15Q274.36 41.2 275.99 38.23Q277.63 35.27 280.57 33.66Q283.51 32.04 287.36 32.04Q291.2 32.04 294.14 33.66Q297.08 35.27 298.72 38.23Q300.36 41.2 300.36 45.15V45.82Q300.36 49.83 298.72 52.77Q297.08 55.7 294.14 57.32Q291.2 58.93 287.36 58.93ZM287.36 55.24Q291.41 55.24 293.83 52.66Q296.25 50.09 296.25 45.72V45.25Q296.25 40.88 293.83 38.31Q291.41 35.74 287.36 35.74Q283.35 35.74 280.91 38.31Q278.46 40.88 278.46 45.25V45.72Q278.46 50.09 280.91 52.66Q283.35 55.24 287.36 55.24ZM306.18 58.2V21.8H310.29V43.22H311.02L322.66 32.77H328.38L314.29 45.15L328.8 58.2H323.13L311.02 47.12H310.29V58.2Z"
      />
    </svg>
  )
}
