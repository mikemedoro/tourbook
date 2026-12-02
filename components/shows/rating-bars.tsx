import type * as React from "react"

import { cn } from "@/lib/utils"

export type RatingAspect = { label: string; value: number }

/**
 * Five segments, one per point: ratings are whole numbers from 1 to 5, so the
 * bar never implies precision the data doesn't have. Empty segments are drawn
 * hollow in the input tone (3:1 against the page and cards) rather than as a pale fill,
 * so filled and empty differ in shape as well as shade.
 * Decorative: the numeral beside the label carries the value.
 */
export function RatingBars({ value, className }: { value: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex gap-1", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={cn("h-1 flex-1", n <= value ? "bg-foreground" : "border border-input")}
        />
      ))}
    </span>
  )
}

/**
 * The four aspect ratings as a row of labelled bars: the label and its numeral
 * on one line, the bar under them. Shared by the feed and the show verdict so
 * the same data is always drawn the same way.
 */
export function RatingAspects({
  aspects,
  className,
}: {
  aspects: RatingAspect[]
  className?: string
}) {
  if (aspects.length === 0) return null
  return (
    <ul
      aria-label="Ratings"
      className={cn("grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4", className)}
    >
      {aspects.map((a) => (
        <li key={a.label} className="flex flex-col gap-1.5">
          <p className="flex items-baseline justify-between gap-2">
            <span className="type-label">{a.label}</span>
            <span className="font-mono text-meta font-semibold tabular-nums">
              {a.value}
              <span className="sr-only"> out of 5</span>
            </span>
          </p>
          <RatingBars value={a.value} />
        </li>
      ))}
    </ul>
  )
}

/** The overall score as a large numeral with its scale. */
export function OverallScore({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("font-mono leading-none font-bold tabular-nums", className)}>
      {value}
      <span className="text-[0.45em] font-normal text-label">/5</span>
    </span>
  )
}

/**
 * The verdict as a strip of ruled cells along the foot of a framed sheet:
 * Overall first and widest, then one cell per aspect. Rules are 1px gaps over
 * the border colour, so they stay right however many aspects were rated.
 * Phones: Overall takes the row, aspects pair up below it.
 */
export function RatingStrip({
  overall,
  aspects,
  className,
}: {
  overall: number | null
  aspects: RatingAspect[]
  className?: string
}) {
  if (overall === null && aspects.length === 0) return null
  return (
    <div
      role="group"
      aria-label="Ratings"
      style={{ "--aspects": Math.max(aspects.length, 1) } as React.CSSProperties}
      className={cn(
        "grid grid-cols-2 gap-px border-t bg-border",
        overall !== null
          ? "sm:grid-cols-[11rem_repeat(var(--aspects),minmax(0,1fr))]"
          : "sm:grid-cols-[repeat(var(--aspects),minmax(0,1fr))]",
        className,
      )}
    >
      {overall !== null && (
        <p className="col-span-2 flex items-baseline justify-between gap-3 bg-card px-4 py-3.5 sm:col-span-1 sm:flex-col sm:items-start sm:justify-start sm:gap-2 sm:px-6">
          <span className="type-label">Overall</span>
          <span>
            <OverallScore value={overall} className="text-3xl" />
            <span className="sr-only"> out of 5</span>
          </span>
        </p>
      )}
      {aspects.map((a, i) => (
        <div
          key={a.label}
          className={cn(
            "flex flex-col justify-between gap-3 bg-card px-4 py-3.5 sm:px-6",
            // An odd aspect out on phones takes the whole row
            i === aspects.length - 1 && aspects.length % 2 === 1 && "col-span-2 sm:col-span-1",
          )}
        >
          <p className="flex items-baseline justify-between gap-2">
            <span className="type-label">{a.label}</span>
            <span className="font-mono text-meta font-bold tabular-nums">
              {a.value}
              <span className="sr-only"> out of 5</span>
            </span>
          </p>
          <RatingBars value={a.value} />
        </div>
      ))}
    </div>
  )
}
