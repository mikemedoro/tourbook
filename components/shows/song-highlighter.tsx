"use client"

import { Fragment } from "react"

import { HeartIcon } from "@/components/shows/heart-icon"
import { cn } from "@/lib/utils"

export type HighlightSong = {
  /** Stable key for the highlighted set: a row id when editing, the title when logging. */
  key: string
  name: string
  isEncore: boolean
}

interface SongHighlighterProps {
  songs: HighlightSong[]
  highlighted: Set<string>
  onToggle: (key: string) => void
}

/**
 * The setlist drawn exactly as the show page draws it, with every row a
 * toggle. Every row carries an outline heart, and picking a song fills it.
 */
export function SongHighlighter({ songs, highlighted, onToggle }: SongHighlighterProps) {
  if (songs.length === 0) return null
  const firstEncore = songs.findIndex((s) => s.isEncore)

  return (
    <ol className="-mx-3 border-t">
      {songs.map((song, i) => {
        const on = highlighted.has(song.key)
        return (
          <Fragment key={`${song.key}-${i}`}>
            {i === firstEncore && i > 0 && (
              <li
                aria-hidden="true"
                className="border-b border-dashed border-rule px-3 pt-5 pb-2 type-label"
              >
                Encore
              </li>
            )}
            <li>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(song.key)}
                className={cn(
                  "grid w-full cursor-pointer grid-cols-setlist items-baseline gap-x-2 border-b px-3 py-2.5 text-left transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  on ? "font-semibold" : "hover:bg-card",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-meta tabular-nums",
                    on ? "text-signal" : "text-label",
                  )}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 text-base break-words">
                  {song.name || (
                    <span className="font-normal text-muted-foreground italic">Unnamed song</span>
                  )}
                  {song.isEncore && <span className="sr-only"> (encore)</span>}
                </span>
                <HeartIcon
                  filled={on}
                  aria-hidden="true"
                  className={cn(
                    "size-4 self-center transition-colors",
                    on ? "text-signal" : "text-input",
                  )}
                />
              </button>
            </li>
          </Fragment>
        )
      })}
    </ol>
  )
}
