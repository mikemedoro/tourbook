import type { Metadata } from "next"
import Link from "next/link"

import { AuthSheet, OrDivider } from "@/components/auth/auth-sheet"
import { GoogleButton } from "@/components/auth/google-button"
import { LoginForm } from "@/components/auth/login-form"
import { safeNextPath, withNext } from "@/lib/next-path"

export const metadata: Metadata = { title: "Log in" }

type Props = { searchParams: Promise<{ next?: string | string[] }> }

export default async function LoginPage({ searchParams }: Props) {
  const { next: nextParam } = await searchParams
  const next = safeNextPath(typeof nextParam === "string" ? nextParam : null)

  return (
    <AuthSheet
      label="Log in"
      title="Welcome back"
      description="Pick up where you left off."
      footer={
        <>
          No Tourbook yet?{" "}
          <Link href={withNext("/register", next)} className="ink-link">
            Start one
          </Link>
        </>
      }
    >
      <GoogleButton next={next} />
      <OrDivider />
      <LoginForm next={next} />
    </AuthSheet>
  )
}
