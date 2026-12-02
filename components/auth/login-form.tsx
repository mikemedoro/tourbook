"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Button } from "@/components/ui/button"
import { FieldCell, FieldGroup } from "@/components/ui/form-section"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { authErrorMessage } from "@/lib/auth-errors"
import { createClient } from "@/lib/supabase/client"

const schema = z.object({
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Passwords are at least 8 characters."),
})

type FormValues = z.infer<typeof schema>

/** `next`: where to go after logging in, already checked with safeNextPath. */
export function LoginForm({ next }: { next?: string | null }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setLoading(true)
    const { error } = await createClient().auth.signInWithPassword(values)
    setLoading(false)

    if (error) {
      toast.error(authErrorMessage(error))
      return
    }

    router.push(next ?? "/feed")
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <FieldGroup>
        <FieldCell id="email" error={errors.email?.message}>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...register("email")}
          />
        </FieldCell>
        <FieldCell id="password" error={errors.password?.message}>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            {...register("password")}
          />
        </FieldCell>
      </FieldGroup>

      <Button type="submit" variant="signal" size="lg" className="mt-3 w-full" disabled={loading}>
        {loading && <Loader2 className="animate-spin" />}
        {loading ? "Logging in…" : "Log in"}
      </Button>
    </form>
  )
}
