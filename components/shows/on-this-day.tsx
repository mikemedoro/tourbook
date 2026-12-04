import Link from "next/link"

import { ListHead } from "@/components/ui/list-head"
import { yearsAgo, type Anniversary } from "@/lib/on-this-day"

/** The viewer's shows from today's date in earlier years, most recent first. */
export function OnThisDay({ shows, today }: { shows: Anniversary[]; today: string }) {
  const label = new Date(`${today}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })

  return (
    // A note pinned above the feed: a step lighter than the framed entries
    // below it, with a signal edge, so it can't be mistaken for one of them
    <section
      aria-labelledby="on-this-day"
      className="flex flex-col border-l-2 border-signal bg-popover px-4 pt-4 pb-1 sm:px-6"
    >
      <ListHead id="on-this-day" title="On this day" aside={label} />
      <ul className="flex flex-col">
        {shows.map((s) => (
          <li key={s.href} className="border-b last:border-b-0">
            <Link
              href={s.href}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2.5 transition-colors hover:text-signal focus-visible:text-signal"
            >
              <span className="min-w-0 truncate type-headliner text-xl leading-tight">
                {s.artist}
              </span>
              <span className="type-spec text-muted-foreground tabular-nums">
                {yearsAgo(s.date, today)}
              </span>
              <span className="col-span-2 min-w-0 truncate text-sm text-muted-foreground">
                {[s.venue, s.city].filter(Boolean).join(", ")}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
