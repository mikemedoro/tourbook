"use client"

import { useImperativeHandle, useRef, useState, type Ref } from "react"
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile"

import { cn } from "@/lib/utils"

/*
 * Cloudflare Turnstile for the email sign-up and log-in forms. Supabase checks
 * the token itself (Authentication → Attack Protection), so a bot posting
 * straight to the auth API is turned away too, not just one using the form.
 *
 * Without NEXT_PUBLIC_TURNSTILE_SITE_KEY there's no widget and no token, which
 * only works while CAPTCHA protection is off in Supabase.
 */

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY

export type CaptchaHandle = {
  /**
   * A fresh token, waiting for the challenge if it isn't solved yet. If there
   * isn't one to be had (the script was blocked, or the challenge failed or
   * timed out), it gives up and returns nothing: Supabase then answers
   * captcha_failed, which the form shows like any other auth error.
   */
  token(): Promise<string | undefined>
  /** Tokens are single-use: get a new one after every attempt. */
  reset(): void
}

/**
 * The widget. It takes no room unless Turnstile wants the visitor to tick a
 * box, and only then shows, with a gap below it.
 */
export function Captcha({ ref }: { ref: Ref<CaptchaHandle> }) {
  const widget = useRef<TurnstileInstance>(null)
  // Set while Turnstile can't produce a token, so a submit doesn't sit through
  // getResponsePromise's 30-second timeout. Turnstile retries on its own, and
  // a later success clears it.
  const failed = useRef(false)
  const [interactive, setInteractive] = useState(false)

  useImperativeHandle(
    ref,
    () => ({
      async token() {
        if (!SITE_KEY || failed.current) return undefined
        try {
          return await widget.current?.getResponsePromise()
        } catch {
          return undefined
        }
      },
      reset() {
        failed.current = false
        setInteractive(false)
        widget.current?.reset()
      },
    }),
    [],
  )

  if (!SITE_KEY) return null

  const fail = () => {
    failed.current = true
  }

  return (
    <Turnstile
      ref={widget}
      siteKey={SITE_KEY}
      className={cn(interactive && "mb-5")}
      // "flexible" sets a 300px min-width even while the widget is hidden,
      // which overflows the auth sheet on the narrowest phones.
      style={{ minWidth: 0 }}
      options={{ theme: "dark", size: "flexible", appearance: "interaction-only" }}
      scriptOptions={{ onError: fail }}
      onError={fail}
      onUnsupported={fail}
      onSuccess={() => {
        failed.current = false
      }}
      onBeforeInteractive={() => setInteractive(true)}
    />
  )
}
