"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, RefreshCw } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { ArtistSearch } from "@/components/shows/artist-search"
import { RatingFields, type RatingField } from "@/components/shows/rating-input"
import { SetlistPicker } from "@/components/shows/setlist-picker"
import { SongHighlighter } from "@/components/shows/song-highlighter"
import { Button } from "@/components/ui/button"
import { FormActions } from "@/components/ui/form-actions"
import { Field, FieldCell, FieldGroup, FormSection, Optional } from "@/components/ui/form-section"
import { Frame } from "@/components/ui/frame"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { formatShowDateLong, todayShowDate } from "@/lib/format"
import { flattenSetlist, type FlatSong } from "@/lib/setlistfm/songs"
import { showHref, type ShowUrlFields } from "@/lib/show-url"
import { createClient } from "@/lib/supabase/client"
import type { SetlistFmArtist, SetlistFmSetlist } from "@/types/setlistfm"

const schema = z.object({
  show_date: z
    .string()
    .min(1, "Add the date of the show.")
    // The feed runs by show date, so a future date would sit on top of it
    .refine((d) => d <= todayShowDate(), "That date hasn’t happened yet."),
  venue_name: z.string().min(1, "Add the venue."),
  venue_city: z.string().min(1, "Add the city."),
  venue_state: z.string().optional(),
  venue_country: z.string().optional(),
  other_acts: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
})

type FormValues = z.infer<typeof schema>

/** One of the user's shows by the artist being logged, to catch logging it twice. */
type LoggedShow = ShowUrlFields & { setlist_id: string | null }

interface LogShowFormProps {
  userId: string
}

export function LogShowForm({ userId }: LogShowFormProps) {
  const router = useRouter()
  const supabase = createClient()

  // Artist state
  const [selectedArtist, setSelectedArtist] = useState<SetlistFmArtist | null>(null)

  // The user's shows by this artist, once loaded
  const [loggedShows, setLoggedShows] = useState<LoggedShow[]>([])
  const artistMbid = useRef<string | null>(null)

  // Setlist state
  const [selectedSetlist, setSelectedSetlist] = useState<SetlistFmSetlist | null>(null)
  const [songs, setSongs] = useState<FlatSong[]>([])
  const [highlighted, setHighlighted] = useState<Set<string>>(new Set())

  // Ratings
  const [overallRating, setOverallRating] = useState(0)
  const [soundRating, setSoundRating] = useState(0)
  const [crowdRating, setCrowdRating] = useState(0)
  const [setlistRating, setSetlistRating] = useState(0)
  const [venueRating, setVenueRating] = useState(0)

  // Precise venue coords (geocoded from venue name+city)
  const [venueCoords, setVenueCoords] = useState<{ lat: number; lng: number } | null>(null)

  // Photos
  const [photos, setPhotos] = useState<File[]>([])

  // Other acts auto-fetch state
  const [loadingOtherActs, setLoadingOtherActs] = useState(false)

  // Submission state
  const [saving, setSaving] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      show_date: "",
      venue_name: "",
      venue_city: "",
      venue_state: "",
      venue_country: "",
      other_acts: "",
      notes: "",
    },
  })
  const showDate = useWatch({ control, name: "show_date" })

  function handleArtistSelect(artist: SetlistFmArtist) {
    setSelectedArtist(artist)
    setLoggedShows([])
    artistMbid.current = artist.mbid
    supabase
      .from("shows")
      .select("short_id, artist_name, venue_name, venue_city, show_date, setlist_id")
      .eq("user_id", userId)
      .eq("artist_mbid", artist.mbid)
      .then(({ data, error }) => {
        // Only a nicety: the database refuses a second log of a setlist anyway
        if (error) console.error("Couldn’t load your shows by this artist:", error.message)
        else if (artistMbid.current === artist.mbid) setLoggedShows(data)
      })
    setSelectedSetlist(null)
    setSongs([])
    setHighlighted(new Set())
  }

  function handleSetlistSelect(setlist: SetlistFmSetlist) {
    setSelectedSetlist(setlist)
    setVenueCoords(null)
    const [d, m, y] = setlist.eventDate.split("-")
    setValue("show_date", `${y}-${m}-${d}`)
    setValue("venue_name", setlist.venue.name)
    setValue("venue_city", setlist.venue.city.name)
    setValue("venue_state", setlist.venue.city.state ?? "")
    setValue("venue_country", setlist.venue.city.country.name)

    setSongs(flattenSetlist(setlist))
    setHighlighted(new Set())

    // Auto-fetch other acts (other artists at the same venue on the same date)
    fetchOtherActs(setlist.venue.id, setlist.eventDate, setlist.artist.name)

    // Geocode the venue via server-side Nominatim proxy for precise coordinates
    if (setlist.venue.name) {
      const params = new URLSearchParams({
        name: setlist.venue.name,
        city: setlist.venue.city.name,
      })
      fetch(`/api/geocode?${params}`)
        .then((r) => r.json())
        .then((data) => {
          if (data?.lat && data?.lng) {
            setVenueCoords({ lat: data.lat, lng: data.lng })
          }
        })
        .catch(() => {})
    }
  }

  function toggleHighlight(songName: string) {
    setHighlighted((prev) => {
      const next = new Set(prev)
      if (next.has(songName)) {
        next.delete(songName)
      } else {
        next.add(songName)
      }
      return next
    })
  }

  function fetchOtherActs(venueId: string, date: string, excludeArtist: string) {
    setLoadingOtherActs(true)
    fetch(
      `/api/setlistfm/venue-setlists?venueId=${venueId}&date=${date}&exclude=${encodeURIComponent(excludeArtist)}`,
    )
      .then((r) => r.json())
      .then((data) => {
        if (data.other_acts?.length > 0) {
          setValue("other_acts", data.other_acts.join(", "))
        }
      })
      .catch(() => {})
      .finally(() => setLoadingOtherActs(false))
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files) return
    const files = Array.from(e.target.files).slice(0, 1)
    setPhotos(files)
  }

  async function uploadPhotos(showId: string): Promise<string[]> {
    const paths: string[] = []
    for (const file of photos) {
      const ext = file.name.split(".").pop()
      const path = `${userId}/${showId}/${crypto.randomUUID()}.${ext}`
      const { error } = await supabase.storage.from("show-photos").upload(path, file, {
        contentType: file.type,
      })
      if (error) {
        console.error("Photo upload failed:", error.message)
      } else {
        paths.push(path)
      }
    }
    return paths
  }

  async function onSubmit(values: FormValues) {
    if (!selectedArtist) {
      toast.error("Pick an artist first.")
      return
    }

    // Geocode if we don't have precise coords yet (manual entry path)
    let coords = venueCoords
    if (!coords && values.venue_name && values.venue_city) {
      try {
        const params = new URLSearchParams({ name: values.venue_name, city: values.venue_city })
        const r = await fetch(`/api/geocode?${params}`)
        const data = await r.json()
        if (data?.lat && data?.lng) coords = { lat: data.lat, lng: data.lng }
      } catch {}
    }

    const venueData = {
      venue_name: values.venue_name,
      venue_city: values.venue_city,
      venue_state: values.venue_state || "",
      venue_country: values.venue_country || "",
      venue_lat: coords?.lat ?? selectedSetlist?.venue.city.coords?.lat ?? null,
      venue_lng: coords?.lng ?? selectedSetlist?.venue.city.coords?.long ?? null,
    }

    setSaving(true)

    try {
      // Show + setlist in one transaction: either both are saved or neither.
      const { data: showId, error: showError } = await supabase.rpc("log_show", {
        p_show: {
          artist_name: selectedArtist.name,
          artist_mbid: selectedArtist.mbid,
          ...venueData,
          show_date: values.show_date,
          setlist_id: selectedSetlist?.id ?? null,
          overall_rating: overallRating || null,
          sound_rating: soundRating || null,
          crowd_rating: crowdRating || null,
          setlist_rating: setlistRating || null,
          venue_rating: venueRating || null,
          notes: values.notes || null,
          other_acts: values.other_acts?.trim() || null,
        },
        p_songs: songs.map((song, i) => ({
          song_name: song.name,
          position: i + 1,
          is_encore: song.isEncore,
          is_highlighted: highlighted.has(song.name),
        })),
      })

      if (showError?.code === "23505" && showError.message.includes("shows_user_setlist_key")) {
        toast.error("You’ve already logged this show.")
        return
      }
      if (showError || !showId) {
        throw new Error(showError?.message ?? "log_show returned no id")
      }

      // Photos live in Storage, outside the DB transaction. The show is
      // already saved, so a photo failure warns rather than failing the log.
      let photoFailed = false
      if (photos.length > 0) {
        const paths = await uploadPhotos(showId)
        photoFailed = paths.length < photos.length
        if (paths.length > 0) {
          const { error: photoRowError } = await supabase
            .from("show_photos")
            .insert(paths.map((path) => ({ show_id: showId, storage_path: path })))
          if (photoRowError) {
            photoFailed = true
            await supabase.storage.from("show-photos").remove(paths)
          }
        }
      }

      if (photoFailed) {
        toast.warning("Show logged, but the photo didn’t save. You can add it from Edit.")
      } else {
        toast.success("Show logged. One more for the collection.")
      }
      // log_show returns the uuid; the show page redirects it to the readable URL
      router.push(`/show/${showId}`)
      router.refresh()
    } catch (err) {
      console.error("Logging the show failed:", err)
      toast.error("Couldn’t log the show. Try again.")
    } finally {
      setSaving(false)
    }
  }

  // Setlists already logged lead to the show instead of logging it again
  const loggedSetlists = new Map(
    loggedShows.flatMap((s) => (s.setlist_id ? [[s.setlist_id, showHref(s)] as const] : [])),
  )
  // Picked before the user's shows had loaded: it can't be logged again
  const alreadyLogged = Boolean(selectedSetlist && loggedSetlists.has(selectedSetlist.id))
  // Shows typed in without a setlist can't be matched for sure, so the same
  // artist on the same date gets a warning rather than a block
  const sameDay = showDate ? loggedShows.find((s) => s.show_date === showDate) : undefined

  const ratingFields: RatingField[] = [
    { label: "Overall", value: overallRating, onChange: setOverallRating },
    { label: "Sound", value: soundRating, onChange: setSoundRating },
    { label: "Setlist", value: setlistRating, onChange: setSetlistRating },
    { label: "Venue", value: venueRating, onChange: setVenueRating },
    { label: "Crowd", value: crowdRating, onChange: setCrowdRating },
  ]

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Frame as="div">
        <FormSection n={1} title="The show">
          <FieldCell>
            <Label htmlFor="artist">Artist</Label>
            <ArtistSearch onSelect={handleArtistSelect} />
          </FieldCell>

          {selectedArtist && (
            <Field>
              <Label as="span">
                Setlist.fm <Optional />
              </Label>
              <p className="text-sm text-muted-foreground">
                Pick the night and the date, venue, and songs fill themselves in.
              </p>
              <SetlistPicker
                // A new artist gets a fresh picker: no leftover list, page, or search
                key={selectedArtist.mbid}
                mbid={selectedArtist.mbid}
                showDate={showDate}
                logged={loggedSetlists}
                onSelect={handleSetlistSelect}
              />
            </Field>
          )}

          {selectedArtist && (
            <FieldGroup className="border-t border-rule pt-8 sm:grid-cols-2">
              <FieldCell
                id="show_date"
                error={errors.show_date?.message}
                className="sm:col-span-2 sm:w-1/2 sm:pr-3"
              >
                <Label htmlFor="show_date">Date</Label>
                <Input
                  id="show_date"
                  type="date"
                  // Today in the viewer's zone can differ from the server's
                  max={todayShowDate()}
                  suppressHydrationWarning
                  {...register("show_date")}
                />
                {/* Mounted empty, so screen readers announce the warning when it appears */}
                <p role="status" className="text-sm">
                  {sameDay && (
                    <>
                      You’ve already logged {sameDay.artist_name} on{" "}
                      {formatShowDateLong(sameDay.show_date)}, at {sameDay.venue_name}.{" "}
                      <Link href={showHref(sameDay)} className="ink-link">
                        See that show
                      </Link>
                    </>
                  )}
                </p>
              </FieldCell>
              <FieldCell
                id="venue_name"
                error={errors.venue_name?.message}
                className="sm:col-span-2"
              >
                <Label htmlFor="venue_name">Venue</Label>
                <Input
                  id="venue_name"
                  placeholder="e.g. Brooklyn Steel"
                  {...register("venue_name")}
                />
              </FieldCell>
              <FieldCell id="venue_city" error={errors.venue_city?.message}>
                <Label htmlFor="venue_city">City</Label>
                <Input id="venue_city" placeholder="e.g. Brooklyn" {...register("venue_city")} />
              </FieldCell>
              <FieldCell>
                <Label htmlFor="venue_state">
                  State or region <Optional />
                </Label>
                <Input id="venue_state" placeholder="e.g. NY" {...register("venue_state")} />
              </FieldCell>
              <FieldCell className="sm:col-span-2">
                <Label htmlFor="venue_country">
                  Country <Optional />
                </Label>
                <Input
                  id="venue_country"
                  placeholder="e.g. United States"
                  {...register("venue_country")}
                />
              </FieldCell>
            </FieldGroup>
          )}
        </FormSection>

        {songs.length > 0 && (
          <FormSection
            n={2}
            title="Highlights"
            aside={`${highlighted.size} of ${songs.length}`}
            hint="Tap the songs you’d want to remember."
          >
            <SongHighlighter
              songs={songs.map((song) => ({
                key: song.name,
                name: song.name,
                isEncore: song.isEncore,
              }))}
              highlighted={highlighted}
              onToggle={toggleHighlight}
            />
          </FormSection>
        )}

        <FormSection
          n={songs.length > 0 ? 3 : 2}
          title="Ratings"
          hint="Out of 5. Skip any you don’t want to rate."
        >
          <RatingFields fields={ratingFields} />
        </FormSection>

        <FormSection n={songs.length > 0 ? 4 : 3} title="Notes and photo">
          <FieldCell
            id="other_acts"
            hint={
              selectedSetlist
                ? "Filled in from setlist.fm. Fix anything that’s off."
                : "Separate names with commas."
            }
          >
            <Label htmlFor="other_acts">
              Also on the bill <Optional />
            </Label>
            <div className="flex items-end gap-3">
              <div className="relative flex-1">
                <Input
                  id="other_acts"
                  placeholder="e.g. Jockstrap, Good Looks"
                  {...register("other_acts")}
                />
                {loadingOtherActs && (
                  <Loader2 className="absolute top-1/2 right-0 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
                )}
              </div>
              {selectedSetlist && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={loadingOtherActs}
                  onClick={() =>
                    fetchOtherActs(
                      selectedSetlist.venue.id,
                      selectedSetlist.eventDate,
                      selectedSetlist.artist.name,
                    )
                  }
                >
                  <RefreshCw />
                  Refetch
                </Button>
              )}
            </div>
          </FieldCell>

          <FieldCell>
            <Label htmlFor="notes">
              Notes <Optional />
            </Label>
            <Textarea
              id="notes"
              placeholder="What do you want to remember about the night?"
              rows={4}
              className="min-h-32 font-serif text-2xl leading-snug md:text-2xl"
              {...register("notes")}
            />
          </FieldCell>

          <FieldCell
            id="photos"
            hint={
              photos.length > 0
                ? `${photos[0].name} selected`
                : "One photo, shown at the top of the show."
            }
          >
            <Label htmlFor="photos">
              Photo <Optional />
            </Label>
            <Input id="photos" type="file" accept="image/*" onChange={handlePhotoChange} />
          </FieldCell>
        </FormSection>

        <FormActions className="border-t px-4 py-4 sm:px-6">
          <Button type="submit" variant="signal" disabled={saving || alreadyLogged}>
            {saving && <Loader2 className="animate-spin" />}
            {saving ? "Saving…" : "Log show"}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={saving}>
            Cancel
          </Button>
        </FormActions>
      </Frame>
    </form>
  )
}
