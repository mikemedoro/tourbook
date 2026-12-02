/**
 * How artists are told apart across an archive.
 *
 * Grouping prefers the MusicBrainz id, because two logs of the same artist can
 * carry different display strings ("Godspeed You! Black Emperor" vs "Godspeed
 * You! Black Emperor "), and setlist.fm occasionally revises names. Rows
 * without an mbid fall back to a case- and space-folded name, so manually
 * entered shows still merge with each other.
 */

/** Display form of an artist name: trimmed, inner whitespace collapsed. */
export function cleanArtistName(name: string) {
  return name.trim().replace(/\s+/g, " ")
}

/** Grouping key: the MusicBrainz id when there is one, else the folded name. */
export function artistKey(name: string, mbid?: string | null) {
  return mbid?.trim() || cleanArtistName(name).toLowerCase()
}
