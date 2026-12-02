"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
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
import { showHref } from "@/lib/show-url"
import { createClient } from "@/lib/supabase/client"
import type { ShowPhoto, ShowWithRelations } from "@/types/database"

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

interface EditShowFormProps {
  show: ShowWithRelations
  username: string
}

export function EditShowForm({ show, username }: EditShowFormProps) {
  const router = useRouter()
  const supabase = createClient()

  const [highlighted, setHighlighted] = useState<Set<string>>(
    new Set(show.setlist_songs.filter((s) => s.is_highlighted).map((s) => s.id)),
  )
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

      // Highlight changes: at most two batched updates instead of one per song
      const turnOn = show.setlist_songs
        .filter((s) => !s.is_highlighted && highlighted.has(s.id))
        .map((s) => s.id)
      const turnOff = show.setlist_songs
        .filter((s) => s.is_highlighted && !highlighted.has(s.id))
        .map((s) => s.id)
      const highlightResults = await Promise.all([
        turnOn.length > 0
          ? supabase.from("setlist_songs").update({ is_highlighted: true }).in("id", turnOn)
          : null,
        turnOff.length > 0
          ? supabase.from("setlist_songs").update({ is_highlighted: false }).in("id", turnOff)
          : null,
      ])
      const highlightError = highlightResults.find((r) => r?.error)?.error
      if (highlightError) throw new Error(highlightError.message)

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

  const songs = [...show.setlist_songs].sort((a, b) => a.position - b.position)
  const n = (i: number) => (songs.length > 0 ? i : i - 1)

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

        {songs.length > 0 && (
          <FormSection
            n={2}
            title="Highlights"
            aside={`${highlighted.size} of ${songs.length}`}
            hint="Tap the songs you’d want to remember."
          >
            <SongHighlighter
              songs={songs.map((song) => ({
                key: song.id,
                name: song.song_name,
                isEncore: song.is_encore,
              }))}
              highlighted={highlighted}
              onToggle={toggleHighlight}
            />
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
