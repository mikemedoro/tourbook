"use client"

import { useRef, useState } from "react"

import { cn } from "@/lib/utils"

export type RatingField = {
  label: string
  value: number
  onChange: (value: number) => void
}

/**
 * Five segments to pick a score from 1 to 5: the same shape the rating is
 * shown in everywhere else, made big enough to tap. 0 means not rated.
 *
 * A radio group with a roving tab stop: Tab lands on the current score,
 * arrows move it, and choosing the current score again clears it.
 */
export function RatingInput({ label, value, onChange }: RatingField) {
  const [hover, setHover] = useState(0)
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const shown = hover || value

  function choose(n: number) {
    onChange(n === value ? 0 : n)
  }

  function onKeyDown(e: React.KeyboardEvent, n: number) {
    const step =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -1
          : 0
    if (!step) return
    e.preventDefault()
    const next = Math.min(5, Math.max(1, n + step))
    onChange(next)
    refs.current[next - 1]?.focus()
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span id={`rating-${label}`} className="type-label">
          {label}
        </span>
        <span className="font-mono text-meta font-bold tabular-nums" aria-hidden="true">
          {shown ? (
            <>
              {shown}
              <span className="font-normal text-label">/5</span>
            </>
          ) : (
            <span className="font-normal text-label">Not rated</span>
          )}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={`rating-${label}`}
        className="flex gap-1"
        onMouseLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            ref={(el) => {
              refs.current[n - 1] = el
            }}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} out of 5`}
            tabIndex={value ? (value === n ? 0 : -1) : n === 1 ? 0 : -1}
            onClick={() => choose(n)}
            onKeyDown={(e) => onKeyDown(e, n)}
            onMouseEnter={() => setHover(n)}
            className="group/seg flex h-9 flex-1 cursor-pointer items-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span
              className={cn(
                "h-2.5 w-full transition-colors",
                n <= shown
                  ? hover
                    ? "bg-signal"
                    : "bg-foreground"
                  : "border border-input group-hover/seg:border-muted-foreground",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  )
}

/**
 * Overall and the four aspects in ruled cells, laid out like the ratings strip
 * on a show so the form previews what it will look like.
 */
export function RatingFields({ fields }: { fields: RatingField[] }) {
  const [overall, ...aspects] = fields
  return (
    <div className="grid grid-cols-1 gap-px border bg-border sm:grid-cols-2">
      <div className="bg-card px-4 py-4 sm:col-span-2">
        <RatingInput {...overall} />
      </div>
      {aspects.map((f) => (
        <div key={f.label} className="bg-card px-4 py-4">
          <RatingInput {...f} />
        </div>
      ))}
    </div>
  )
}
