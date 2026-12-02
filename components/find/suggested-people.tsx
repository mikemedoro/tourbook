import { FollowButton } from "@/components/follows/follow-button"
import { EmptyState } from "@/components/ui/empty-state"
import { ListHead } from "@/components/ui/list-head"
import { UserRow } from "@/components/users/user-row"
import { formatShowDateLong } from "@/lib/format"
import type { Suggestion } from "@/lib/queries/find"

interface SuggestedPeopleProps {
  sharedNights: Suggestion[]
  recent: Suggestion[]
}

/**
 * Find's resting state: people who were at the viewer's shows, then people who
 * logged something lately. Everyone listed is someone the viewer doesn't follow
 * yet, so every button starts as Follow.
 */
export function SuggestedPeople({ sharedNights, recent }: SuggestedPeopleProps) {
  if (sharedNights.length === 0 && recent.length === 0)
    return (
      <div className="border border-dashed border-rule">
        <EmptyState
          title="No one new to suggest"
          description="You already follow everyone who’s logged a show lately. Search above for anyone else by name or username."
        />
      </div>
    )

  return (
    <div className="flex flex-col gap-10">
      {sharedNights.length > 0 && (
        <PeopleList
          id="find-shared"
          title="At your shows"
          aside={`${sharedNights.length} ${sharedNights.length === 1 ? "person" : "people"}`}
          people={sharedNights}
          meta={(p) =>
            p.shared > 1
              ? `${p.shared} nights in common · last ${p.artist}`
              : `${p.artist} · ${formatShowDateLong(p.showDate)}`
          }
        />
      )}
      {recent.length > 0 && (
        <PeopleList
          id="find-recent"
          title="Recently active"
          people={recent}
          meta={(p) => `Logged ${p.artist} · ${formatShowDateLong(p.showDate)}`}
        />
      )}
    </div>
  )
}

function PeopleList({
  id,
  title,
  aside,
  people,
  meta,
}: {
  id: string
  title: string
  aside?: string
  people: Suggestion[]
  meta: (person: Suggestion) => string
}) {
  return (
    <section aria-labelledby={id}>
      <ListHead id={id} title={title} aside={aside} />
      <ul className="divide-y border-b">
        {people.map((person) => (
          <li key={person.id}>
            <UserRow
              className="px-0"
              username={person.username}
              displayName={person.display_name}
              meta={meta(person)}
              action={
                <FollowButton
                  targetUserId={person.id}
                  username={person.username}
                  initialFollowing={false}
                />
              }
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
