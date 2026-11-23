"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { FormActions } from "@/components/ui/form-actions"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Profile } from "@/types/database"

const schema = z.object({
  display_name: z.string().max(50, "Max 50 characters").optional(),
  bio: z.string().max(160, "Max 160 characters").optional(),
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
    watch,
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

  const bioValue = watch("bio") ?? ""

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
      toast.error("Failed to save profile.")
      return
    }

    toast.success("Profile updated.")
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5 max-w-md">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="display_name">Name</Label>
        <Input id="display_name" placeholder="Your name" {...register("display_name")} />
        {errors.display_name && (
          <p className="text-destructive text-xs">{errors.display_name.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="bio">Bio</Label>
          <span className="text-xs text-muted-foreground">{bioValue.length}/160</span>
        </div>
        <Textarea
          id="bio"
          placeholder="Tell people a little about yourself…"
          rows={3}
          className="resize-none"
          {...register("bio")}
        />
        {errors.bio && (
          <p className="text-destructive text-xs">{errors.bio.message}</p>
        )}
      </div>

      <Separator />

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor="is_private">Private profile</Label>
          <p id="is_private-description" className="text-xs text-muted-foreground">
            Only you can see your profile and shows, including people who
            already follow you. You won&apos;t appear in search, feeds, or
            Recent shows.
          </p>
        </div>
        <Controller
          control={control}
          name="is_private"
          render={({ field }) => (
            <Switch
              id="is_private"
              aria-describedby="is_private-description"
              className="mt-0.5"
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked)}
              onBlur={field.onBlur}
              inputRef={field.ref}
            />
          )}
        />
      </div>

      <FormActions>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </FormActions>
    </form>
  )
}
