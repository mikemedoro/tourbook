"use client"

import { useCallback, useRef, useState } from "react"
import { Loader2, Search } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { SetlistFmArtist } from "@/types/setlistfm"

interface ArtistSearchProps {
  onSelect: (artist: SetlistFmArtist) => void
}

export function ArtistSearch({ onSelect }: ArtistSearchProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<SetlistFmArtist[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const search = useCallback(async () => {
    if (query.trim().length < 2) return

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setSearched(false)

    try {
      const res = await fetch(`/api/setlistfm/search?q=${encodeURIComponent(query.trim())}`, {
        signal: controller.signal,
      })
      const data = await res.json()
      setResults(data.artist ?? [])
      setSearched(true)
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        console.error(err)
      }
    } finally {
      setLoading(false)
    }
  }, [query])

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault()
      search()
    }
  }

  function handleSelect(artist: SetlistFmArtist) {
    setResults([])
    setSearched(false)
    setQuery(artist.name)
    onSelect(artist)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-3">
        <Input
          id="artist"
          placeholder="Search for an artist…"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <Button type="button" variant="outline" onClick={search} disabled={loading}>
          {loading ? <Loader2 className="animate-spin" /> : <Search />}
          Search
        </Button>
      </div>

      {results.length > 0 && (
        <ul className="max-h-72 divide-y overflow-y-auto border border-rule bg-popover">
          {results.map((artist) => (
            <li key={artist.mbid}>
              <button
                type="button"
                className="w-full px-3 py-2.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                onClick={() => handleSelect(artist)}
              >
                <span className="font-medium">{artist.name}</span>
                {artist.disambiguation && (
                  <span className="ml-2 text-sm text-muted-foreground">
                    {artist.disambiguation}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {searched && results.length === 0 && (
        <p className="text-sm text-muted-foreground">No artists found for “{query}”.</p>
      )}
    </div>
  )
}
