"use client"

import { useRouter } from "next/navigation"
import { useRef } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2 } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Captcha, type CaptchaHandle } from "@/components/auth/captcha"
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
  const captcha = useRef<CaptchaHandle>(null)

  const {
    register,
    handleSubmit,
    // isSubmitting disables the button, and with it Enter, until the attempt
    // is over: a second submit would reuse the single-use CAPTCHA token.
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(values: FormValues) {
    const { error } = await createClient().auth.signInWithPassword({
      ...values,
      options: { captchaToken: await captcha.current?.token() },
    })
    captcha.current?.reset()

    if (error) {
      toast.error(authErrorMessage(error))
      return
    }

    router.push(next ?? "/feed")
    router.refresh()
  }

  return (
    <form onSubmit={(e) => handleSubmit(onSubmit)(e)} className="flex flex-col gap-5" noValidate>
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

      <div className="mt-3 flex flex-col">
        <Captcha ref={captcha} />
        <Button type="submit" variant="signal" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? "Logging in…" : "Log in"}
        </Button>
      </div>
    </form>
  )
}
