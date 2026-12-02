import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * A framed sheet: a hairline box one step up from the page, with registration
 * marks on its corners. Reserved for real records (a show, a verdict, the
 * archive owner's card), never for decoration, so a frame always means "this
 * is one thing".
 *
 * Sections inside are separated by hairlines (FrameBar for the header strip,
 * FrameFacts for a labelled fact row) rather than nested boxes.
 */
export function Frame({
  as: Tag = "section",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "section" | "article" | "div" | "aside" }) {
  return (
    <Tag className={cn("relative border bg-card text-card-foreground", className)} {...props}>
      <CornerMarks />
      {children}
    </Tag>
  )
}

function CornerMarks() {
  const mark = "pointer-events-none absolute size-2.5 border-foreground"
  return (
    <>
      <span aria-hidden="true" className={cn(mark, "-top-px -left-px border-t border-l")} />
      <span aria-hidden="true" className={cn(mark, "-top-px -right-px border-t border-r")} />
      <span aria-hidden="true" className={cn(mark, "-bottom-px -left-px border-b border-l")} />
      <span aria-hidden="true" className={cn(mark, "-right-px -bottom-px border-r border-b")} />
    </>
  )
}

/** The strip across the top of a sheet: serial and date left, who/when right. */
export function FrameBar({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b px-4 py-2 sm:px-6",
        className,
      )}
      {...props}
    />
  )
}

/**
 * Labelled facts in ruled cells. The rules are the 1px gaps between cells,
 * showing the border colour through, so they stay right at any column count.
 * Phones get two columns; a fact marked `wide` spans both. Pass the desktop
 * column template with `className` (e.g. sm:grid-cols-[2fr_1fr_1fr]).
 */
export function FrameFacts({
  facts,
  className,
}: {
  facts: { label: string; value: React.ReactNode; mono?: boolean; wide?: boolean }[]
  className?: string
}) {
  return (
    <dl className={cn("grid grid-cols-2 gap-px border-t bg-border", className)}>
      {facts.map((f) => (
        <div
          key={f.label}
          className={cn("min-w-0 bg-card px-4 py-3 sm:px-6", f.wide && "col-span-2 sm:col-span-1")}
        >
          <dt className="type-label">{f.label}</dt>
          <dd
            className={cn(
              "mt-1.5 break-words",
              f.mono ? "font-mono text-meta" : "text-base leading-snug",
            )}
          >
            {f.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Where the show falls in its owner's history: "Show 19 of 42", in ink on a light block. */
export function Serial({ n, total, className }: { n: number; total: number; className?: string }) {
  return (
    <span
      className={cn(
        "bg-foreground px-1.5 py-0.5 font-mono text-meta-sm tracking-caps text-background uppercase tabular-nums",
        className,
      )}
    >
      Show {n} of {total}
    </span>
  )
}
