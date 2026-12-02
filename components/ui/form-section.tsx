"use client"

import * as React from "react"

import { FieldControlProvider } from "@/components/ui/field-control"
import { cn } from "@/lib/utils"

/**
 * One numbered part of a framed form: "01 The show", "02 Highlights". The
 * number and title sit on a ruled strip like a FrameBar, so a form reads as
 * the same sheet the show page prints, filled in from the top.
 */
export function FormSection({
  n,
  title,
  aside,
  hint,
  children,
  className,
}: {
  n: number
  title: string
  /** Right-hand side of the strip: a count, a status. */
  aside?: React.ReactNode
  hint?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  const id = `section-${n}`
  return (
    <section aria-labelledby={id} className="border-t first:border-t-0">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b px-4 py-2 sm:px-6">
        <h2
          id={id}
          className="flex items-baseline gap-3 font-mono text-meta-sm tracking-caps uppercase"
        >
          <span className="text-label tabular-nums">{String(n).padStart(2, "0")}</span>
          {title}
        </h2>
        {aside && <span className="type-label">{aside}</span>}
      </div>
      {/* Fields sit 32px apart, so a hint reads with its own field and not the next label */}
      <div className={cn("flex flex-col gap-8 px-4 py-6 sm:px-6 sm:py-8", className)}>
        {hint && <p className="-mt-1 -mb-3 text-sm text-muted-foreground">{hint}</p>}
        {children}
      </div>
    </section>
  )
}

type FieldProps = {
  children: React.ReactNode
  hint?: React.ReactNode
  error?: string
  /** The control's id; the hint and error get ids derived from it. */
  id?: string
  className?: string
}

/**
 * The hint or error under a control, and the context that points the control
 * at it (see field-control). An error replaces the hint rather than stacking.
 */
function FieldMessage({ id, hint, error }: Pick<FieldProps, "id" | "hint" | "error">) {
  if (error) {
    return (
      <p id={id && `${id}-error`} className="mt-1 text-sm text-destructive">
        {error}
      </p>
    )
  }
  if (!hint) return null
  return (
    <p id={id && `${id}-hint`} className="mt-1 text-sm text-muted-foreground">
      {hint}
    </p>
  )
}

function useFieldControl({ id, hint, error }: Pick<FieldProps, "id" | "hint" | "error">) {
  const describedBy = id && (error ? `${id}-error` : hint ? `${id}-hint` : undefined)
  return React.useMemo(() => ({ describedBy, invalid: !!error }), [describedBy, error])
}

/**
 * A label and something that isn't a text line, like a picker, with a hint or
 * error under it. Text controls go in a FieldCell instead.
 */
export function Field({ children, hint, error, id, className }: FieldProps) {
  const control = useFieldControl({ id, hint, error })
  return (
    <FieldControlProvider value={control}>
      <div className={cn("flex flex-col gap-2", className)}>
        {children}
        <FieldMessage id={id} hint={hint} error={error} />
      </div>
    </FieldControlProvider>
  )
}

/**
 * Fields as fill-in lines: label over a bare underline, like a paper form.
 * Lays its cells out on a grid; pass the column template with className
 * (e.g. grid-cols-2), and a cell can span with its own.
 */
export function FieldGroup({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-slot="field-group" className={cn("grid gap-x-6 gap-y-8", className)} {...props} />
  )
}

/**
 * One fill-in line: label on top, the control as an underline under it, then
 * its hint or error. Focus turns the line and label bright; an error turns the
 * line red (the line itself is drawn in globals.css, under "field-cell").
 */
export function FieldCell({ children, hint, error, id, className }: FieldProps) {
  const control = useFieldControl({ id, hint, error })
  return (
    <FieldControlProvider value={control}>
      <div
        data-slot="field-cell"
        data-invalid={error ? true : undefined}
        className={cn("flex min-w-0 flex-col gap-1", className)}
      >
        {children}
        <FieldMessage id={id} hint={hint} error={error} />
      </div>
    </FieldControlProvider>
  )
}

/** "Optional" after a label, quieter than the label itself. */
export function Optional() {
  return <span className="font-normal tracking-normal text-label normal-case">optional</span>
}
