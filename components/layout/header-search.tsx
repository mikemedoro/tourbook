"use client"

import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Autocomplete } from "@base-ui/react/autocomplete"
import { Loader2, Search } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cleanPeopleQuery, searchPeople, type PersonResult } from "@/lib/people-search"
import { createClient } from "@/lib/supabase/client"
import { getInitials, userAvatarColor } from "@/lib/utils"

/** Enough to jump to someone; the Find page has the rest. */
const DROPDOWN_LIMIT = 6
const DEBOUNCE_MS = 200

type Option = { kind: "person"; person: PersonResult } | { kind: "all"; query: string }

/**
 * The header's people search: type a name, pick a person, land on their
 * profile. The last row always opens the full results on Find, which is also
 * where following happens; this dropdown only navigates. "/" focuses it from
 * anywhere outside a text field.
 */
/** viewerId is left out of the results; the style guide renders it without one. */
export function HeaderSearch({ viewerId }: { viewerId?: string }) {
  const router = useRouter()
  const [supabase] = useState(createClient)
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState("")
  // The last answer, with the query it answers. Null until the first one
  // lands, which keeps the dropdown shut: it opens once, with people in it,
  // rather than flashing an empty state and then growing as results arrive.
  const [results, setResults] = useState<{ query: string; people: PersonResult[] } | null>(null)
  // Only the latest search may set results; a slow earlier one is dropped
  const latest = useRef(0)

  const query = cleanPeopleQuery(value)
  // Searching from the first keystroke, so the spinner shows at once. While
  // it does, the previous answer stays up rather than emptying the list.
  const loading = Boolean(query) && results?.query !== query
  const people = query ? (results?.people ?? []) : []

  useEffect(() => {
    const request = ++latest.current
    if (!query) return
    const timer = setTimeout(async () => {
      const found = await searchPeople(supabase, query, {
        excludeId: viewerId,
        limit: DROPDOWN_LIMIT,
      })
      if (request !== latest.current) return
      setResults({ query, people: found })
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [query, supabase, viewerId])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  function go(href: string) {
    setValue("")
    setResults(null)
    inputRef.current?.blur()
    router.push(href)
  }

  const options: Option[] = query
    ? [...people.map((person) => ({ kind: "person" as const, person })), { kind: "all", query }]
    : []

  return (
    <Autocomplete.Root
      items={options}
      value={value}
      onValueChange={(next) => {
        setValue(next)
        if (!cleanPeopleQuery(next)) setResults(null)
      }}
      itemToStringValue={(option: Option) =>
        option.kind === "person"
          ? option.person.display_name || option.person.username
          : option.query
      }
      filter={null}
      autoHighlight
    >
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Autocomplete.Input
          ref={inputRef}
          aria-label="Find people"
          placeholder="Find people"
          className="h-9 w-56 border border-rule bg-transparent pr-8 pl-8 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground hover:border-input focus:border-signal"
        />
        {loading ? (
          <Loader2
            aria-hidden="true"
            className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
          />
        ) : (
          !value && (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 border border-rule px-1.5 font-mono text-meta-sm leading-5 text-label"
            >
              /
            </kbd>
          )
        )}
      </div>

      <Autocomplete.Portal hidden={!query || !results}>
        <Autocomplete.Positioner className="z-50 outline-none" sideOffset={6} align="end">
          <Autocomplete.Popup className="w-80 max-w-(--available-width) border border-rule bg-popover text-popover-foreground shadow-lg">
            <Autocomplete.List className="max-h-(--available-height) overflow-y-auto overscroll-contain py-1">
              {(option: Option) =>
                option.kind === "person" ? (
                  <Autocomplete.Item
                    key={option.person.id}
                    value={option}
                    onClick={() => go(`/profile/${option.person.username}`)}
                    className="flex cursor-pointer items-center gap-3 px-3 py-2 outline-none select-none data-highlighted:bg-accent"
                  >
                    <Avatar className="size-8">
                      <AvatarFallback style={userAvatarColor(option.person.username)}>
                        {getInitials(option.person.display_name, option.person.username)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold">
                        {option.person.display_name || `@${option.person.username}`}
                      </span>
                      {option.person.display_name && (
                        <span className="truncate font-mono text-meta text-label">
                          @{option.person.username}
                        </span>
                      )}
                    </span>
                  </Autocomplete.Item>
                ) : (
                  <Autocomplete.Item
                    key="all"
                    value={option}
                    onClick={() => go(`/find?q=${encodeURIComponent(option.query)}`)}
                    className="mt-1 block cursor-pointer truncate border-t px-3 py-2.5 font-mono text-meta-sm tracking-label text-muted-foreground uppercase outline-none select-none data-highlighted:bg-accent data-highlighted:text-foreground"
                  >
                    {people.length === 0 && !loading ? "No quick matches · " : ""}
                    See all results for “<span className="normal-case">{option.query}</span>”
                  </Autocomplete.Item>
                )
              }
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
