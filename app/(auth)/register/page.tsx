import type { Metadata } from "next"
import Link from "next/link"

import { AuthSheet, OrDivider } from "@/components/auth/auth-sheet"
import { GoogleButton } from "@/components/auth/google-button"
import { RegisterForm } from "@/components/auth/register-form"
import { safeNextPath, withNext } from "@/lib/next-path"

export const metadata: Metadata = { title: "Sign up" }

type Props = { searchParams: Promise<{ next?: string | string[] }> }

export default async function RegisterPage({ searchParams }: Props) {
  const { next: nextParam } = await searchParams
  const next = safeNextPath(typeof nextParam === "string" ? nextParam : null)

  return (
    <AuthSheet
      label="Sign up"
      title="Start your Tourbook"
      description="Every show you’ve been to, with the setlists filled in for you."
      footer={
        <>
          Already have one?{" "}
          <Link href={withNext("/login", next)} className="ink-link">
            Log in
          </Link>
        </>
      }
    >
      <GoogleButton next={next} />
      <OrDivider />
      <RegisterForm next={next} />
    </AuthSheet>
  )
}
