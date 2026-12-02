import { Fragment } from "react"

import { cn } from "@/lib/utils"
import type { SetlistSong } from "@/types/database"

interface SetlistProgrammeProps {
  songs: SetlistSong[]
}

/**
 * The full setlist, set like a running order on a day sheet: numbers in mono,
 * song titles in their own case (song titles are not shouted), highlights on
 * a raised row with an orange number and a "Highlight" tag, and the encore after
 * a dashed tear line.
 *
 * Songs arrive flattened, with is_encore on each, so the encore break goes
 * wherever the flag first flips on.
 */
export function SetlistProgramme({ songs }: SetlistProgrammeProps) {
  const ordered = [...songs].sort((a, b) => a.position - b.position)
  const firstEncore = ordered.findIndex((s) => s.is_encore)

  return (
    <ol>
      {ordered.map((song, i) => (
        <Fragment key={song.id}>
          {i === firstEncore && i > 0 && (
            <li
              aria-hidden="true"
              className="border-b border-dashed border-rule pt-5 pb-2 type-label"
            >
              Encore
            </li>
          )}
          <li
            className={cn(
              "grid grid-cols-setlist items-baseline gap-x-2 border-b py-2.5",
              song.is_highlighted && "-mx-3 bg-muted px-3 font-semibold",
            )}
          >
            <span
              className={cn(
                "font-mono text-meta tabular-nums",
                song.is_highlighted ? "text-signal" : "text-label",
              )}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0 text-base break-words">
              {song.song_name || (
                <span className="font-normal text-muted-foreground italic">Unnamed song</span>
              )}
              {song.is_encore && i === firstEncore && i === 0 && (
                <span className="ml-2 type-label">Encore</span>
              )}
              {(song.is_encore || song.is_highlighted) && (
                <span className="sr-only">
                  {" "}
                  (
                  {[song.is_encore && "encore", song.is_highlighted && "highlight"]
                    .filter(Boolean)
                    .join(", ")}
                  )
                </span>
              )}
            </span>
            {song.is_highlighted && (
              <span aria-hidden="true" className="type-label font-normal text-signal">
                Highlight
              </span>
            )}
          </li>
        </Fragment>
      ))}
    </ol>
  )
}
