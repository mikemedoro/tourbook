"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, RefreshCw, Trash2, X } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { RatingFields, type RatingField } from "@/components/shows/rating-input"
import { SongHighlighter } from "@/components/shows/song-highlighter"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { FormActions } from "@/components/ui/form-actions"
import { FieldCell, FormSection, Optional } from "@/components/ui/form-section"
import { Frame } from "@/components/ui/frame"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { cityLabel } from "@/lib/archive"
import { cleanArtistName } from "@/lib/artist-tally"
import { todayShowDate } from "@/lib/format"
import { showPhotoUrl } from "@/lib/photos"
import { flattenSetlist, songKey } from "@/lib/setlistfm/songs"
import { showHref } from "@/lib/show-url"
import { createClient } from "@/lib/supabase/client"
import type { ShowPhoto, ShowWithRelations } from "@/types/database"
import type { SetlistFmSetlist } from "@/types/setlistfm"

const schema = z.object({
  show_date: z
    .string()
    .min(1, "Add the date of the show.")
    // The feed runs by show date, so a future date would sit on top of it
    .refine((d) => d <= todayShowDate(), "That date hasn’t happened yet."),
  other_acts: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
})

type FormValues = z.infer<typeof schema>

/** A song in the form: a saved row (keyed by its id), or one fresh from setlist.fm. */
type EditSong = { key: string; name: string; isEncore: boolean }

/**
 * A setlist change waiting for Save: refreshed from setlist.fm or removed.
 * `before` is what was saved, so Undo can put it back.
 */
type SetlistChange = {
  kind: "refreshed" | "removed"
  from: number
  to: number
  before: { songs: EditSong[]; highlighted: Set<string> }
}

interface EditShowFormProps {
  show: ShowWithRelations
  username: string
}

export function EditShowForm({ show, username }: EditShowFormProps) {
  const router = useRouter()
  const supabase = createClient()

  const savedSongs = [...show.setlist_songs].sort((a, b) => a.position - b.position)
  const [songs, setSongs] = useState<EditSong[]>(() =>
    savedSongs.map((s) => ({ key: s.id, name: s.song_name, isEncore: s.is_encore })),
  )
  const [highlighted, setHighlighted] = useState<Set<string>>(
    () => new Set(savedSongs.filter((s) => s.is_highlighted).map((s) => s.id)),
  )
  const [setlistChange, setSetlistChange] = useState<SetlistChange | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  // The rows in the database right now. Kept apart from the props so a save
  // that fails after the songs were swapped doesn't swap them a second time.
  const [saved, setSaved] = useState(() =>
    show.setlist_songs.map((s) => ({ id: s.id, isHighlighted: s.is_highlighted })),
  )
  // The setlist buttons come and go, so focus is moved on by hand when one does
  const removeButton = useRef<HTMLButtonElement>(null)
  const refreshButton = useRef<HTMLButtonElement>(null)
  const undoButton = useRef<HTMLButtonElement>(null)
  const focusAfterChange = useRef<"undo" | "actions" | null>(null)
  const [existingPhotos, setExistingPhotos] = useState<ShowPhoto[]>(show.show_photos)
  const [newPhotoFiles, setNewPhotoFiles] = useState<File[]>([])
  const [overallRating, setOverallRating] = useState(show.overall_rating ?? 0)
  const [soundRating, setSoundRating] = useState(show.sound_rating ?? 0)
  const [crowdRating, setCrowdRating] = useState(show.crowd_rating ?? 0)
  const [setlistRating, setSetlistRating] = useState(show.setlist_rating ?? 0)
  const [venueRating, setVenueRating] = useState(show.venue_rating ?? 0)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [loadingOtherActs, setLoadingOtherActs] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      show_date: show.show_date,
      other_acts: show.other_acts ?? "",
      notes: show.notes ?? "",
    },
  })

  function fetchOtherActs() {
    if (!show.setlist_id) return
    setLoadingOtherActs(true)
    fetch(
      `/api/setlistfm/venue-setlists?setlistId=${show.setlist_id}&exclude=${encodeURIComponent(show.artist_name)}`,
    )
      .then((r) => r.json())
      .then((data: { other_acts: string[] }) => {
        setValue("other_acts", data.other_acts.join(", "))
      })
      .catch(() => {})
      .finally(() => setLoadingOtherActs(false))
  }

  function toggleHighlight(songId: string) {
    setHighlighted((prev) => {
      const next = new Set(prev)
      if (next.has(songId)) next.delete(songId)
      else next.add(songId)
      return next
    })
  }

  /**
   * Pull the setlist again, skipping the cache: setlist.fm is filled in by
   * fans, and a setlist that was half done on the night is often finished
   * later. Shown in the form for review; nothing is saved until Save.
   */
  async function refreshSetlist() {
    if (!show.setlist_id) return
    setRefreshing(true)
    try {
      const res = await fetch(`/api/setlistfm/setlist/${show.setlist_id}?fresh=1`)
      if (res.status === 429) {
        toast.error("Setlist.fm needs a breather. Try again in a moment.")
        return
      }
      if (res.status === 404) {
        toast.error("Setlist.fm doesn’t have this setlist anymore.")
        return
      }
      if (!res.ok) throw new Error(`Setlist refresh failed: ${res.status}`)

      const fresh = flattenSetlist((await res.json()) as SetlistFmSetlist)
      if (fresh.length === 0) {
        toast("Setlist.fm doesn’t list any songs for this show yet.")
        return
      }
      const unchanged =
        fresh.length === songs.length &&
        fresh.every(
          (s, i) => songKey(s.name) === songKey(songs[i].name) && s.isEncore === songs[i].isEncore,
        )
      if (unchanged) {
        toast(`Already up to date: setlist.fm has the same ${fresh.length} songs.`)
        return
      }

      // Highlights follow songs by name. After a Remove the form has none to
      // follow, so they come from what was saved.
      const before = setlistChange?.before ?? { songs, highlighted }
      const from = songs.length > 0 ? { songs, highlighted } : before
      const keep = new Set(
        from.songs.filter((s) => from.highlighted.has(s.key)).map((s) => songKey(s.name)),
      )
      const next = fresh.map((s, i) => ({ key: `fresh-${i}`, name: s.name, isEncore: s.isEncore }))

      setSetlistChange({ kind: "refreshed", from: songs.length, to: next.length, before })
      setSongs(next)
      setHighlighted(new Set(next.filter((s) => keep.has(songKey(s.name))).map((s) => s.key)))
    } catch (err) {
      console.error(err)
      toast.error("Couldn’t reach setlist.fm. Try again.")
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    const target = focusAfterChange.current
    focusAfterChange.current = null
    if (target === "undo") undoButton.current?.focus()
    if (target === "actions") (removeButton.current ?? refreshButton.current)?.focus()
  }, [setlistChange])

  /** Clear the songs, saved with Save. The setlist.fm link stays, so Refresh can bring them back. */
  function removeSetlist() {
    focusAfterChange.current = "undo"
    setSetlistChange({
      kind: "removed",
      from: songs.length,
      to: 0,
      before: setlistChange?.before ?? { songs, highlighted },
    })
    setSongs([])
    setHighlighted(new Set())
  }

  function undoSetlistChange() {
    if (!setlistChange) return
    focusAfterChange.current = "actions"
    setSongs(setlistChange.before.songs)
    setHighlighted(setlistChange.before.highlighted)
    setSetlistChange(null)
  }

  /**
   * Swap the saved songs for the form's. The new rows go in before the old
   * ones come out, so a failure part way leaves the old setlist in place
   * rather than none.
   */
  async function replaceSongs() {
    let newIds: string[] = []
    if (songs.length > 0) {
      const { data, error } = await supabase
        .from("setlist_songs")
        .insert(
          songs.map((s, i) => ({
            show_id: show.id,
            song_name: s.name,
            position: i + 1,
            is_encore: s.isEncore,
            is_highlighted: highlighted.has(s.key),
          })),
        )
        .select("id")
      if (error) throw new Error(error.message)
      newIds = data.map((row) => row.id)
    }
    const oldIds = saved.map((s) => s.id)
    if (oldIds.length > 0) {
      const { error } = await supabase.from("setlist_songs").delete().in("id", oldIds)
      if (error) {
        if (newIds.length > 0) await supabase.from("setlist_songs").delete().in("id", newIds)
        throw new Error(error.message)
      }
    }
    // The swap is done: the form's songs are now the saved ones
    setSaved(songs.map((s, i) => ({ id: newIds[i], isHighlighted: highlighted.has(s.key) })))
    setSongs(songs.map((s, i) => ({ ...s, key: newIds[i] })))
    setHighlighted(new Set(songs.flatMap((s, i) => (highlighted.has(s.key) ? [newIds[i]] : []))))
    setSetlistChange(null)
  }

  /** Highlight changes on the saved songs: at most two batched updates instead of one per song. */
  async function saveHighlights() {
    const turnOn = saved
      .filter((s) => !s.isHighlighted && highlighted.has(s.id))
      .map((s) => s.id)
    const turnOff = saved
      .filter((s) => s.isHighlighted && !highlighted.has(s.id))
      .map((s) => s.id)
    const results = await Promise.all([
      turnOn.length > 0
        ? supabase.from("setlist_songs").update({ is_highlighted: true }).in("id", turnOn)
        : null,
      turnOff.length > 0
        ? supabase.from("setlist_songs").update({ is_highlighted: false }).in("id", turnOff)
        : null,
    ])
    const error = results.find((r) => r?.error)?.error
    if (error) throw new Error(error.message)
    setSaved(saved.map((s) => ({ ...s, isHighlighted: highlighted.has(s.id) })))
  }

  async function handleDelete() {
    setDeleting(true)
    const { error } = await supabase.from("shows").delete().eq("id", show.id)
    if (error) {
      toast.error("Couldn’t delete the show. Try again.")
      setDeleting(false)
      return
    }
    toast.success("Show deleted.")
    router.push(`/profile/${username}`)
    router.refresh()
  }

  async function handleDeletePhoto(photo: ShowPhoto) {
    const { error: storageError } = await supabase.storage
      .from("show-photos")
      .remove([photo.storage_path])
    if (storageError) {
      toast.error("Couldn’t remove the photo. Try again.")
      return
    }
    await supabase.from("show_photos").delete().eq("id", photo.id)
    setExistingPhotos((prev) => prev.filter((p) => p.id !== photo.id))
  }

  function handleNewPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (!e.target.files) return
    const slots = 1 - existingPhotos.length
    setNewPhotoFiles(Array.from(e.target.files).slice(0, slots))
  }

  async function onSubmit(values: FormValues) {
    setSaving(true)

    try {
      const { error: showError } = await supabase
        .from("shows")
        .update({
          show_date: values.show_date,
          overall_rating: overallRating || null,
          sound_rating: soundRating || null,
          crowd_rating: crowdRating || null,
          setlist_rating: setlistRating || null,
          venue_rating: venueRating || null,
          notes: values.notes || null,
          other_acts: values.other_acts?.trim() || null,
        })
        .eq("id", show.id)

      if (showError) throw new Error(showError.message)

      if (setlistChange) await replaceSongs()
      else await saveHighlights()

      // Upload new photos
      if (newPhotoFiles.length > 0) {
        const paths: string[] = []
        for (const file of newPhotoFiles) {
          const ext = file.name.split(".").pop()
          const path = `${show.user_id}/${show.id}/${crypto.randomUUID()}.${ext}`
          const { error } = await supabase.storage
            .from("show-photos")
            .upload(path, file, { contentType: file.type })
          if (error) toast.error(`Couldn’t upload ${file.name}.`)
          else paths.push(path)
        }
        if (paths.length > 0) {
          const { error: photoRowError } = await supabase
            .from("show_photos")
            .insert(paths.map((p) => ({ show_id: show.id, storage_path: p })))
          if (photoRowError) {
            await supabase.storage.from("show-photos").remove(paths)
            throw new Error("The photo didn’t save.")
          }
        }
      }

      toast.success("Changes saved.")
      router.push(showHref({ ...show, show_date: values.show_date }))
      router.refresh()
    } catch (err) {
      console.error("Show update failed:", err)
      toast.error("Couldn’t save your changes. Try again.")
    } finally {
      setSaving(false)
    }
  }

  const ratingFields: RatingField[] = [
    { label: "Overall", value: overallRating, onChange: setOverallRating },
    { label: "Sound", value: soundRating, onChange: setSoundRating },
    { label: "Setlist", value: setlistRating, onChange: setSetlistRating },
    { label: "Venue", value: venueRating, onChange: setVenueRating },
    { label: "Crowd", value: crowdRating, onChange: setCrowdRating },
  ]

  // Shown while there are songs, or a setlist.fm link to refresh from
  const hasSetlistSection = show.setlist_songs.length > 0 || Boolean(show.setlist_id)
  const n = (i: number) => (hasSetlistSection ? i : i - 1)

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Frame as="div">
        <FormSection n={1} title="The show">
          {/* Artist and venue come from setlist.fm and stay fixed */}
          <div className="flex flex-col gap-2">
            <p className="type-headliner text-3xl sm:text-4xl">
              {cleanArtistName(show.artist_name)}
            </p>
            <p className="text-muted-foreground">
              {[show.venue_name.trim(), cityLabel(show)].filter(Boolean).join(", ")}
            </p>
          </div>
          <FieldCell id="show_date" error={errors.show_date?.message} className="sm:w-1/2">
            <Label htmlFor="show_date">Date</Label>
            <Input
              id="show_date"
              type="date"
              // Today in the viewer's zone can differ from the server's
              max={todayShowDate()}
              suppressHydrationWarning
              {...register("show_date")}
            />
          </FieldCell>
        </FormSection>

        {hasSetlistSection && (
          <FormSection
            n={2}
            title="Setlist"
            aside={
              songs.length > 0 ? `${highlighted.size} of ${songs.length} highlighted` : undefined
            }
            hint={
              songs.length > 0
                ? "Tap the songs you’d want to remember."
                : setlistChange
                  ? undefined
                  : show.setlist_id
                    ? "No songs saved for this show. Setlist.fm may have them by now."
                    : "No songs saved for this show."
            }
          >
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-3">
                {show.setlist_id && (
                  <Button
                    ref={refreshButton}
                    type="button"
                    variant="outline"
                    disabled={refreshing || saving}
                    onClick={refreshSetlist}
                  >
                    {refreshing ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                    Refresh from setlist.fm
                  </Button>
                )}
                {songs.length > 0 && (
                  <Button
                    ref={removeButton}
                    type="button"
                    variant="outline"
                    disabled={refreshing || saving}
                    onClick={removeSetlist}
                  >
                    <X />
                    Remove setlist
                  </Button>
                )}
              </div>
              {setlistChange && (
                <p role="status" className="text-sm">
                  {setlistChange.kind === "refreshed"
                    ? `Updated from setlist.fm: ${setlistChange.from} → ${setlistChange.to} songs. Save to keep it.`
                    : "Setlist removed. Save to confirm."}{" "}
                  <button
                    ref={undoButton}
                    type="button"
                    disabled={refreshing || saving}
                    onClick={undoSetlistChange}
                    className="ink-link"
                  >
                    Undo
                  </button>
                </p>
              )}
            </div>
            <SongHighlighter songs={songs} highlighted={highlighted} onToggle={toggleHighlight} />
          </FormSection>
        )}

        <FormSection n={n(3)} title="Ratings" hint="Out of 5. Skip any you don’t want to rate.">
          <RatingFields fields={ratingFields} />
        </FormSection>

        <FormSection n={n(4)} title="Notes and photo">
          <FieldCell id="other_acts" hint="Separate names with commas.">
            <Label htmlFor="other_acts">
              Also on the bill <Optional />
            </Label>
            <div className="flex items-end gap-3">
              <Input
                id="other_acts"
                placeholder="e.g. Jockstrap, Good Looks"
                {...register("other_acts")}
              />
              {show.setlist_id && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={loadingOtherActs}
                  onClick={fetchOtherActs}
                >
                  {loadingOtherActs ? <Loader2 className="animate-spin" /> : <RefreshCw />}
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
              rows={4}
              placeholder="What do you want to remember about the night?"
              className="min-h-32 font-serif text-2xl leading-snug md:text-2xl"
              {...register("notes")}
            />
          </FieldCell>

          <FieldCell
            id="photos"
            hint={
              existingPhotos.length > 0
                ? "Remove this photo to add a different one."
                : newPhotoFiles.length > 0
                  ? `${newPhotoFiles[0].name} selected`
                  : "One photo, shown at the top of the show."
            }
          >
            <Label htmlFor="photos">
              Photo <Optional />
            </Label>
            {existingPhotos.map((photo) => (
              <div
                key={photo.id}
                className="relative aspect-3/2 w-full max-w-xs overflow-hidden border"
              >
                <Image
                  src={showPhotoUrl(photo.storage_path)}
                  alt="Your photo from the show"
                  fill
                  sizes="320px"
                  className="object-cover"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleDeletePhoto(photo)}
                  className="absolute top-2 right-2 border-rule bg-background/90 hover:bg-background"
                >
                  <X />
                  Remove
                </Button>
              </div>
            ))}
            {existingPhotos.length === 0 && (
              <Input id="photos" type="file" accept="image/*" onChange={handleNewPhotoChange} />
            )}
          </FieldCell>
        </FormSection>

        <FormActions
          className="border-t px-4 py-4 sm:px-6"
          destructive={
            <AlertDialog>
              <AlertDialogTrigger
                type="button"
                className={buttonVariants({ variant: "destructive" })}
                disabled={saving || deleting}
              >
                <Trash2 />
                Delete
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this show?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {cleanArtistName(show.artist_name)} at {show.venue_name.trim()} comes off your
                    profile, with its setlist, ratings, notes and photo. This can’t be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDelete}
                    disabled={deleting}
                    variant="destructive-solid"
                  >
                    {deleting && <Loader2 className="animate-spin" />}
                    Delete show
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          }
        >
          <Button type="submit" disabled={saving || deleting}>
            {saving && <Loader2 className="animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving || deleting}
          >
            Cancel
          </Button>
        </FormActions>
      </Frame>
    </form>
  )
}
