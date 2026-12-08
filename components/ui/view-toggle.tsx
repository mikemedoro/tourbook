"use client"

import Link from "next/link"

import { cn } from "@/lib/utils"

export type ViewToggleItem<T extends string> = { value: T; label: string; href?: string }

const ITEM =
  "flex h-8 shrink-0 items-center border px-3 font-mono text-meta-sm tracking-caps uppercase transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
const ACTIVE = "border-foreground bg-foreground text-background"
const INACTIVE = "border-rule text-muted-foreground hover:text-foreground"

/**
 * Two or more views of the same list, as separate square buttons with the
 * active one filled with ink: the feed's Following / Everyone and the
 * profile's Shows / Artists / Venues / Cities.
 *
 * Items with an href are links, for views that live in the URL, and the active
 * one is the current page. Without hrefs they're toggle buttons that call
 * onChange.
 */
export function ViewToggle<T extends string>({
  items,
  value,
  onChange,
  className,
  ...labelled
}: {
  items: ViewToggleItem<T>[]
  value: T
  onChange?: (value: T) => void
  className?: string
  "aria-label"?: string
  "aria-labelledby"?: string
}) {
  const links = items.every((item) => item.href)

  if (links) {
    return (
      <nav {...labelled} className={cn("flex gap-1.5", className)}>
        {items.map((item) => {
          const active = item.value === value
          return (
            <Link
              key={item.value}
              href={item.href!}
              aria-current={active ? "page" : undefined}
              scroll={false}
              className={cn(ITEM, active ? ACTIVE : INACTIVE)}
            >
              {item.label}
            </Link>
          )
        })}
      </nav>
    )
  }

  return (
    <div role="group" {...labelled} className={cn("flex gap-1.5", className)}>
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange?.(item.value)}
            className={cn(ITEM, "cursor-pointer", active ? ACTIVE : INACTIVE)}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
