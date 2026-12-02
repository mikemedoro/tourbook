import { NextResponse, type NextRequest } from "next/server"
import { createServerClient } from "@supabase/ssr"

import { safeNextPath } from "@/lib/next-path"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          )
        },
      },
    },
  )

  // Refresh the session — required for Server Components
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // Protect app routes. Show pages (/show/[id]) and profiles (/profile/[username])
  // are public, so only edit screens are guarded here; RLS decides what's readable.
  const isAppRoute =
    ["/feed", "/log-show"].some((p) => pathname.startsWith(p)) ||
    /^\/show\/[^/]+\/edit\/?$/.test(pathname)

  if (!user && isAppRoute) {
    // Back to this page after login
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.search = ""
    url.searchParams.set("next", pathname + request.nextUrl.search)
    return NextResponse.redirect(url)
  }

  // Signed-in visitors skip the auth pages, straight to where they were headed
  const isAuthRoute = pathname === "/login" || pathname === "/register"
  if (user && isAuthRoute) {
    const next = safeNextPath(request.nextUrl.searchParams.get("next")) ?? "/feed"
    return NextResponse.redirect(new URL(next, request.url))
  }

  return supabaseResponse
}
