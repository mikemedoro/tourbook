export type NavItem = {
  href: string
  label: string
  /** Extra path prefixes that count as this item (e.g. a show page under My shows). */
  match?: string[]
}

/**
 * The primary destinations, in order. My shows needs a username; before
 * onboarding has set one, it points at onboarding instead. Find isn't here: on
 * desktop it's the header search, and the phone tab bar adds its own Find tab.
 */
export function primaryNav(username: string | null): NavItem[] {
  return [
    { href: "/feed", label: "Feed" },
    {
      href: username ? `/profile/${username}` : "/onboarding",
      label: "My shows",
    },
    { href: "/shoebox", label: "Shoebox" },
  ]
}

export function isNavActive(pathname: string, href: string, match: string[] = []) {
  return [href, ...match].some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
