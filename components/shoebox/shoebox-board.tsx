"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { memo, useCallback, useEffect, useRef, useState } from "react"
import { LayoutGrid, Shuffle } from "lucide-react"

import { TicketStub } from "@/components/shoebox/ticket-stub"
import { Button } from "@/components/ui/button"
import { formatShowDateLong } from "@/lib/format"
import {
  boardWidth,
  clamp,
  scatter,
  TICKET_H,
  TICKET_W,
  tidy,
  type Layout,
  type Placement,
  type Ticket,
} from "@/lib/ticket"
import { cn } from "@/lib/utils"

/** Pointer travel (screen px) before a press on a stub counts as a drag, not a click. */
const DRAG_THRESHOLD = 4
/**
 * On touch, a stub is picked up by pressing and holding it this long; a swipe
 * before then scrolls the page. On a phone the stubs cover the screen, so
 * without the hold the page couldn't scroll at all.
 */
const HOLD_MS = 280
/** Two clicks or taps on one stub within this long open it. */
const DOUBLE_MS = 350
/** Highest a stub can be dragged: tilted, its corners still clear the clip above the board. */
const TOP_INSET = 16

type Drag = {
  index: number
  el: HTMLElement
  pointerId: number
  startX: number
  startY: number
  from: Placement
  at: { x: number; y: number }
  /** Picked up: lifted, on top, following the pointer. */
  moved: boolean
  /** Touch only: waiting out HOLD_MS before the stub can be picked up. */
  hold: ReturnType<typeof setTimeout> | null
}

function pickUp(d: Drag, z: number) {
  d.moved = true
  d.el.setPointerCapture(d.pointerId)
  d.el.dataset.dragging = ""
  d.el.style.zIndex = String(z)
}

function transform({ x, y, r }: { x: number; y: number; r: number }) {
  return `translate3d(${x}px, ${y}px, 0) rotate(${r}deg)`
}

/**
 * The shoebox: every stub tossed onto one board, to pick up and move around.
 *
 * The board is laid out in fixed units (see lib/ticket) and scaled to fit the
 * page, so stubs keep their print proportions at any width. Dragging writes
 * the held stub's transform straight to the DOM and only tells React on drop,
 * so a move repaints one stub, however many are in the box.
 */
export function ShoeboxBoard({ tickets }: { tickets: Ticket[] }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const boardTopRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState<number | null>(null)
  const [scale, setScale] = useState(1)
  /** Window height left below the board's top, in board units: the board fills at least this. */
  const [minHeight, setMinHeight] = useState(0)
  const [mode, setMode] = useState<"scatter" | "tidy">("scatter")
  const [salt, setSalt] = useState("")
  const [layout, setLayout] = useState<Layout | null>(null)
  // Only climbs, so a stub just picked up is always above the dealt ones (z 1…n)
  const topZ = useRef(tickets.length)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)

  // Fit the board to the window: its width, and the height left below it.
  // A new size re-deals the stubs.
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const measure = () => {
      const available = el.clientWidth
      const w = boardWidth(available)
      const s = Math.min(1, available / w)
      const top = (boardTopRef.current ?? el).getBoundingClientRect().top + window.scrollY
      setWidth(w)
      setScale(s)
      // Rounded down to 8, so sub-pixel jitter doesn’t re-deal the box and the page never outgrows the window
      setMinHeight(Math.floor(Math.max(0, window.innerHeight - top) / s / 8) * 8)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener("resize", measure)
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])

  // A layout is dealt for a board size, mode and toss; drags then edit it in place
  const layoutKey = `${width}|${minHeight}|${mode}|${salt}`
  const [dealtFor, setDealtFor] = useState("")
  if (width !== null && dealtFor !== layoutKey) {
    setDealtFor(layoutKey)
    setLayout(
      mode === "tidy" ? tidy(tickets, width, minHeight) : scatter(tickets, width, salt, minHeight),
    )
  }

  const scaleRef = useRef(scale)
  const layoutRef = useRef(layout)
  useEffect(() => {
    scaleRef.current = scale
    layoutRef.current = layout
  })

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLElement>, index: number) => {
    if (e.button !== 0 || !layoutRef.current) return
    const from = layoutRef.current.placements[index]
    const d: Drag = {
      index,
      el: e.currentTarget,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      from,
      at: { x: from.x, y: from.y },
      moved: false,
      hold: null,
    }
    drag.current = d
    suppressClick.current = false
    if (e.pointerType === "touch") {
      d.hold = setTimeout(() => {
        d.hold = null
        if (drag.current === d) pickUp(d, ++topZ.current)
      }, HOLD_MS)
    }
  }, [])

  // Once a stub is held on touch, the finger moves it instead of the page
  const boardRef = useRef<HTMLUListElement>(null)
  const boardMounted = layout !== null
  useEffect(() => {
    const el = boardRef.current
    if (!el) return
    const block = (e: TouchEvent) => {
      if (drag.current?.moved) e.preventDefault()
    }
    el.addEventListener("touchmove", block, { passive: false })
    return () => el.removeEventListener("touchmove", block)
  }, [boardMounted])

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current
    const board = layoutRef.current
    if (!d || !board || e.pointerId !== d.pointerId) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      if (d.hold) {
        // A swipe, not a hold: let the page scroll
        clearTimeout(d.hold)
        drag.current = null
        return
      }
      pickUp(d, ++topZ.current)
    }
    const s = scaleRef.current
    const w = d.el.parentElement!.offsetWidth / s
    d.at = {
      // Up to half a stub can hang off the sides and bottom, like over a
      // table's edge; never the top, where the toolbar is
      x: clamp(d.from.x + dx / s, -TICKET_W / 2, w - TICKET_W / 2),
      y: clamp(d.from.y + dy / s, TOP_INSET, board.height - TICKET_H / 2),
    }
    d.el.style.transform = transform({ ...d.at, r: d.from.r })
  }, [])

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    drag.current = null
    if (d.hold) clearTimeout(d.hold)
    if (!d.moved) return
    suppressClick.current = true
    delete d.el.dataset.dragging
    const placed = { ...d.from, ...d.at, z: topZ.current }
    setLayout((prev) => {
      if (!prev) return prev
      const placements = prev.placements.slice()
      placements[d.index] = placed
      return { ...prev, placements }
    })
  }, [])

  // Stubs are links, but here a click means "pick up", so one click does
  // nothing and two open the show: a nudge mid-arrange never navigates away.
  // Timed by hand rather than with dblclick, which phones don't send reliably.
  // Enter on a focused stub and cmd/ctrl/shift-clicks still behave like links.
  const router = useRouter()
  const lastClick = useRef<{ href: string; at: number } | null>(null)
  const onClick = useCallback(
    (e: React.MouseEvent, href: string) => {
      if (suppressClick.current) {
        // The click a drag ends with
        e.preventDefault()
        suppressClick.current = false
        return
      }
      if (e.detail === 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      e.preventDefault()
      const now = e.timeStamp
      const last = lastClick.current
      if (last && last.href === href && now - last.at < DOUBLE_MS) {
        lastClick.current = null
        router.push(href)
      } else {
        lastClick.current = { href, at: now }
      }
    },
    [router],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4 border-t-3 border-b border-t-foreground py-3">
        <div className="flex flex-col gap-1">
          <p className="type-label">
            {tickets.length} {tickets.length === 1 ? "stub" : "stubs"}
          </p>
          {/* How to use it, in the device's own words */}
          <p className="text-sm text-muted-foreground">
            <span className="hidden pointer-fine:inline">Drag to move. Double-click to open.</span>
            <span className="hidden pointer-coarse:inline">Hold to move. Double-tap to open.</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setMode("scatter")
              setSalt(String(Date.now()))
            }}
          >
            <Shuffle />
            Shuffle
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-pressed={mode === "tidy"}
            onClick={() => setMode("tidy")}
          >
            <LayoutGrid />
            Tidy up
          </Button>
        </div>
      </div>

      {/* Full bleed: the board spans the window, not the page column, and runs
          down to the window's bottom over the page's bottom padding */}
      {/* overflow: clip, so a stub hanging off the sides or bottom is cut off and
          adds nothing to the page's width or height (clip-path would hide it but
          the page would still grow). It starts in the gap above the board, so a
          stub lifted near the top keeps its corners and shadow. */}
      <div
        ref={containerRef}
        className="relative left-1/2 -mt-4 -mb-28 w-dvw -translate-x-1/2 overflow-clip pt-4 sm:-mb-24"
      >
        <div
          ref={boardTopRef}
          className="relative"
          style={{ height: layout ? layout.height * scale : 0 }}
        >
          {layout && width !== null && (
            <ul
              ref={boardRef}
              aria-label="Ticket stubs"
              className="absolute top-0 left-0 origin-top-left"
              style={{ width, height: layout.height, transform: `scale(${scale})` }}
            >
              {tickets.map((ticket, i) => (
                <Stub
                  key={ticket.id}
                  ticket={ticket}
                  index={i}
                  placement={layout.placements[i]}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onClick={onClick}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

type StubProps = {
  ticket: Ticket
  index: number
  placement: Placement
  onPointerDown: (e: React.PointerEvent<HTMLElement>, index: number) => void
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => void
  onPointerUp: (e: React.PointerEvent<HTMLElement>) => void
  onClick: (e: React.MouseEvent, href: string) => void
}

/** Memoised: a drop re-renders the one stub that moved, not the whole box. */
const Stub = memo(function Stub({
  ticket,
  index,
  placement,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onClick,
}: StubProps) {
  return (
    <li
      className={cn(
        // Vertical swipes scroll the page; touchmove is blocked only while a stub is held
        "absolute top-0 left-0 touch-pan-y [-webkit-touch-callout:none]",
        // Shuffle and Tidy glide; a held stub follows the pointer exactly
        "transition-transform duration-500 ease-out motion-reduce:transition-none",
        "data-dragging:transition-none data-dragging:will-change-transform",
      )}
      style={{ transform: transform(placement), zIndex: placement.z }}
      onPointerDown={(e) => onPointerDown(e, index)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      // A long press picks a stub up, so it mustn't also open the link menu
      onContextMenu={(e) => e.preventDefault()}
    >
      <Link
        href={ticket.href}
        draggable={false}
        onClick={(e) => onClick(e, ticket.href)}
        aria-label={`${ticket.artist}, ${ticket.venue}, ${formatShowDateLong(ticket.date)}`}
        title="Double-click to open"
        className="block cursor-grab rounded-sm transition-[filter] outline-none hover:brightness-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background active:cursor-grabbing"
      >
        <TicketStub ticket={ticket} />
      </Link>
    </li>
  )
})
