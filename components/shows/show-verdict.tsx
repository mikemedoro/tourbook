import Link from "next/link"

import { OverallScore, RatingAspects } from "@/components/shows/rating-bars"
import { Frame } from "@/components/ui/frame"
import { showHref, type ShowUrlFields } from "@/lib/show-url"
import type { Show } from "@/types/database"

interface ShowVerdictProps {
  show: Pick<
    Show,
    "overall_rating" | "sound_rating" | "setlist_rating" | "venue_rating" | "crowd_rating"
  > &
    ShowUrlFields
  songCount: number
  highlightCount: number
  isOwner: boolean
  ownerName: string
}

/**
 * The verdict panel beside the setlist: the overall score as a large numeral,
 * the four aspects as labelled bars, and a ruled foot with the highlights.
 * Uses the same RatingAspects as everywhere else, so a rating always reads the
 * same way.
 */
export function ShowVerdict({
  show,
  songCount,
  highlightCount,
  isOwner,
  ownerName,
}: ShowVerdictProps) {
  const aspects = [
    { label: "Sound", value: show.sound_rating },
    { label: "Setlist", value: show.setlist_rating },
    { label: "Venue", value: show.venue_rating },
    { label: "Crowd", value: show.crowd_rating },
  ].filter((a): a is { label: string; value: number } => a.value !== null)

  const rated = show.overall_rating !== null || aspects.length > 0

  return (
    <Frame aria-labelledby="verdict">
      <div className="border-b px-4 py-3 sm:px-6">
        <h2 id="verdict" className="type-label text-foreground">
          Verdict
        </h2>
      </div>

      <div className="flex flex-col gap-6 px-4 py-5 sm:px-6 sm:py-6">
        {rated ? (
          <>
            {show.overall_rating !== null && (
              <p className="flex items-baseline gap-3">
                <OverallScore value={show.overall_rating} className="text-5xl" />
                <span className="sr-only"> out of 5</span>
                <span className="type-label">Overall</span>
              </p>
            )}
            <RatingAspects aspects={aspects} className="sm:grid-cols-2" />
          </>
        ) : (
          <div>
            <p className="type-title text-2xl text-label">Not rated</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {isOwner ? (
                <Link href={`${showHref(show)}/edit`} className="ink-link">
                  Rate this show
                </Link>
              ) : (
                `${ownerName} hasn't scored this one yet.`
              )}
            </p>
          </div>
        )}
      </div>

      {songCount > 0 && (
        <dl className="grid grid-cols-2 gap-px border-t bg-border">
          <div className="bg-card px-4 py-3 sm:px-6">
            <dt className="type-label">Songs</dt>
            <dd className="mt-1.5 font-mono text-meta tabular-nums">{songCount}</dd>
          </div>
          <div className="bg-card px-4 py-3 sm:px-6">
            <dt className="type-label">Highlights</dt>
            <dd className="mt-1.5 font-mono text-meta tabular-nums">
              {highlightCount > 0 ? `${highlightCount} of ${songCount}` : "None"}
            </dd>
          </div>
        </dl>
      )}
    </Frame>
  )
}
