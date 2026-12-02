"use client"

import { Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

interface SongHighlighterProps {
  songs: Array<{ name: string; isEncore: boolean }>
  highlighted: Set<string>
  onToggle: (name: string) => void
}

export function SongHighlighter({ songs, highlighted, onToggle }: SongHighlighterProps) {
  if (songs.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">Click a song to mark it as a highlight.</p>
      <div className="flex flex-wrap gap-1.5">
        {songs.map((song, i) => {
          const isHighlighted = highlighted.has(song.name)
          return (
            <button
              key={`${song.name}-${i}`}
              type="button"
              onClick={() => onToggle(song.name)}
              className="rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <Badge
                variant={isHighlighted ? "default" : "outline"}
                className={cn(
                  "cursor-pointer text-xs transition-colors",
                  song.isEncore && "italic opacity-80",
                )}
              >
                {isHighlighted && <Star className="mr-1 h-3 w-3 fill-current" />}
                {song.name}
              </Badge>
            </button>
          )
        })}
      </div>
    </div>
  )
}
