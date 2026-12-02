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
import { withNext } from "@/lib/next-path"
import { createClient } from "@/lib/supabase/client"

const schema = z.object({
  first_name: z.string().trim().min(1, "Enter your first name.").max(50),
  last_name: z.string().trim().min(1, "Enter your last name.").max(50),
  username: z
    .string()
    .min(3, "At least 3 characters.")
    .max(30, "30 characters at most.")
    .regex(/^[a-zA-Z0-9_]+$/, "Letters, numbers, and underscores only.")
    .transform((v) => v.toLowerCase()),
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "At least 8 characters."),
})

type FormInput = z.input<typeof schema>
type FormValues = z.output<typeof schema>

/** `next`: where to go once the account is confirmed, already checked with safeNextPath. */
export function RegisterForm({ next }: { next?: string | null }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    setLoading(true)
    const { error } = await createClient().auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: {
          username: values.username,
          full_name: `${values.first_name} ${values.last_name}`,
        },
        emailRedirectTo: `${location.origin}${withNext("/auth/callback", next)}`,
      },
    })
    setLoading(false)

    if (error) {
      toast.error(authErrorMessage(error))
      return
    }

    toast.success("Almost there. Check your email to confirm your account.")
    router.push(withNext("/login", next))
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <FieldGroup className="grid-cols-2">
        <FieldCell id="first_name" error={errors.first_name?.message}>
          <Label htmlFor="first_name">First name</Label>
          <Input id="first_name" autoComplete="given-name" {...register("first_name")} />
        </FieldCell>
        <FieldCell id="last_name" error={errors.last_name?.message}>
          <Label htmlFor="last_name">Last name</Label>
          <Input id="last_name" autoComplete="family-name" {...register("last_name")} />
        </FieldCell>
        <FieldCell id="username" className="col-span-2" error={errors.username?.message}>
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            autoComplete="username"
            className="lowercase"
            {...register("username")}
          />
        </FieldCell>
        <FieldCell id="email" className="col-span-2" error={errors.email?.message}>
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...register("email")}
          />
        </FieldCell>
        <FieldCell id="password" className="col-span-2" error={errors.password?.message}>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            {...register("password")}
          />
        </FieldCell>
      </FieldGroup>

      <Button type="submit" variant="signal" size="lg" className="mt-3 w-full" disabled={loading}>
        {loading && <Loader2 className="animate-spin" />}
        {loading ? "Creating your Tourbook…" : "Create account"}
      </Button>
    </form>
  )
}
