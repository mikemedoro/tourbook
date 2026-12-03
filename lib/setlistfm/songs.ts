import type { SetlistFmSetlist } from "@/types/setlistfm"

/** A song as Tourbook keeps it: setlist.fm's sets flattened into one running order. */
export type FlatSong = { name: string; isEncore: boolean }

/** Every song in play order, each marked with whether its set was an encore. */
export function flattenSetlist(setlist: SetlistFmSetlist): FlatSong[] {
  return setlist.sets.set.flatMap((set) => {
    const isEncore = typeof set.encore === "number" && set.encore > 0
    return set.song.map((song) => ({ name: song.name, isEncore }))
  })
}

/** Folded for matching one song to another: case, spacing and curly quotes ignored. */
export function songKey(name: string) {
  return name.trim().replace(/\s+/g, " ").replace(/[‘’]/g, "'").toLowerCase()
}
