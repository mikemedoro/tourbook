"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { authErrorMessage } from "@/lib/auth-errors"
import { withNext } from "@/lib/next-path"
import { createClient } from "@/lib/supabase/client"

/** Google sign-in, for both login and sign-up: Supabase makes the account on first use. */
export function GoogleButton({ next }: { next?: string | null }) {
  const [redirecting, setRedirecting] = useState(false)

  async function signIn() {
    setRedirecting(true)
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}${withNext("/auth/callback", next)}` },
    })
    // On success the browser is already leaving; only a failure comes back here
    if (error) {
      toast.error(authErrorMessage(error))
      setRedirecting(false)
    }
  }

  return (
    <Button variant="outline" size="lg" className="w-full" onClick={signIn} disabled={redirecting}>
      {redirecting && <Loader2 className="animate-spin" />}
      {redirecting ? "Redirecting…" : "Continue with Google"}
    </Button>
  )
}
