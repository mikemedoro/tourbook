"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Button, buttonVariants } from "@/components/ui/button"
import { FormActions } from "@/components/ui/form-actions"
import { FieldCell, FormSection, Optional } from "@/components/ui/form-section"
import { Frame } from "@/components/ui/frame"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import type { Profile } from "@/types/database"

const NAME_MAX = 50
const BIO_MAX = 160

const schema = z.object({
  display_name: z.string().max(NAME_MAX, `Keep your name under ${NAME_MAX} characters.`).optional(),
  bio: z.string().max(BIO_MAX, `Keep your bio under ${BIO_MAX} characters.`).optional(),
  is_private: z.boolean(),
})

type FormValues = z.infer<typeof schema>

interface EditProfileFormProps {
  profile: Profile
}

export function EditProfileForm({ profile }: EditProfileFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const [saving, setSaving] = useState(false)

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      display_name: profile.display_name ?? "",
      bio: profile.bio ?? "",
      is_private: !profile.is_public,
    },
  })

  const bioValue = useWatch({ control, name: "bio" }) ?? ""

  async function onSubmit(values: FormValues) {
    setSaving(true)
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: values.display_name || null,
        bio: values.bio || null,
        is_public: !values.is_private,
      })
      .eq("id", profile.id)

    setSaving(false)

    if (error) {
      toast.error("Couldn’t save your profile. Try again.")
      return
    }

    toast.success("Profile updated.")
    router.refresh()
  }

  const bioOver = bioValue.length > BIO_MAX

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Frame as="div">
        <FormSection
          n={1}
          title="Profile"
          aside={<span className="normal-case">@{profile.username}</span>}
        >
          <FieldCell
            id="display_name"
            error={errors.display_name?.message}
            hint="Shown on your profile and beside your shows."
          >
            <Label htmlFor="display_name">Name</Label>
            <Input
              id="display_name"
              placeholder="Your name"
              autoComplete="name"
              {...register("display_name")}
            />
          </FieldCell>

          <FieldCell id="bio" error={errors.bio?.message}>
            <div className="flex items-baseline justify-between">
              <Label htmlFor="bio">
                Bio <Optional />
              </Label>
              <span
                aria-live="polite"
                className={cn(
                  "font-mono text-meta-sm tabular-nums",
                  bioOver ? "text-destructive" : "text-label",
                )}
              >
                {bioValue.length}/{BIO_MAX}
              </span>
            </div>
            <Textarea
              id="bio"
              placeholder="A line about the music you go out for."
              rows={3}
              className="resize-none text-lg md:text-lg"
              {...register("bio")}
            />
          </FieldCell>
        </FormSection>

        <FormSection n={2} title="Privacy">
          <div className="flex items-start justify-between gap-6">
            <div className="flex flex-col gap-2">
              <Label htmlFor="is_private">Private profile</Label>
              <p id="is_private-description" className="max-w-md text-sm text-muted-foreground">
                Only you can see your profile and shows, including people who already follow you.
                You won’t appear in search, feeds or Recent shows.
              </p>
            </div>
            <Controller
              control={control}
              name="is_private"
              render={({ field }) => (
                <Switch
                  id="is_private"
                  aria-describedby="is_private-description"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked)}
                  onBlur={field.onBlur}
                  inputRef={field.ref}
                />
              )}
            />
          </div>
        </FormSection>

        <FormActions className="border-t px-4 py-4 sm:px-6">
          <Button type="submit" disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            {saving ? "Saving…" : "Save changes"}
          </Button>
          <Link
            href={`/profile/${profile.username}`}
            className={buttonVariants({ variant: "outline" })}
          >
            View profile
          </Link>
        </FormActions>
      </Frame>
    </form>
  )
}
