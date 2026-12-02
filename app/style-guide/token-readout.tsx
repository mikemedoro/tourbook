"use client"

import { useEffect, useState } from "react"

/**
 * Normalises any CSS colour to sRGB hex by painting it and reading the pixel.
 *
 * Chrome computes these tokens to `lab()`, and both getComputedStyle and canvas
 * fillStyle serialise straight back to `lab()`, so neither gives us hex.
 * Reading the rasterised pixel does, whatever colour space the source used.
 */
function toRgb(input: string): [number, number, number, number] | null {
  if (!input) return null
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = "#000"
  ctx.fillStyle = input
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return [r, g, b, a]
}

function readToken(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

function hex([r, g, b]: [number, number, number, number]) {
  return `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`
}

/** WCAG 2.x relative luminance. */
function luminance([r, g, b]: [number, number, number, number]) {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function contrast(a: [number, number, number, number], b: [number, number, number, number]) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * Reads the resolved value of a CSS custom property at runtime, so this page
 * reports what globals.css says today rather than a copy that drifts.
 */
export function TokenValue({ name }: { name: string }) {
  const [value, setValue] = useState("")
  useEffect(() => {
    const rgb = toRgb(readToken(name))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the DOM once on mount
    setValue(rgb ? hex(rgb) : readToken(name))
  }, [name])
  return (
    <code className="font-mono text-meta-sm break-all text-muted-foreground">{value || " "}</code>
  )
}

/**
 * Measured contrast between two tokens, with the WCAG bar it has to clear.
 * Text needs 4.5:1; control edges and meaningful marks need 3:1 (1.4.11).
 */
export function ContrastValue({
  fg,
  bg,
  min,
}: {
  fg: string
  bg: string
  /** The bar this pairing must clear, or null for decorative pairings. */
  min: number | null
}) {
  const [ratio, setRatio] = useState<number | null>(null)
  useEffect(() => {
    const a = toRgb(readToken(fg))
    const b = toRgb(readToken(bg))
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the DOM once on mount
    if (a && b) setRatio(contrast(a, b))
  }, [fg, bg])

  if (ratio === null) return <span className="font-mono text-meta"> </span>
  const pass = min === null || ratio >= min
  return (
    <span className="flex flex-col gap-x-2 font-mono text-meta tabular-nums sm:flex-row sm:items-baseline">
      <span className="font-semibold">{ratio.toFixed(1)}:1</span>
      <span className={pass ? "text-label" : "font-semibold text-destructive"}>
        {min === null ? "decorative" : pass ? `passes ${min}:1` : `fails ${min}:1`}
      </span>
    </span>
  )
}
