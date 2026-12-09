import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UserRow } from "@/components/users/user-row"
import type { Profile } from "@/types/database"

type FriendProfile = Pick<Profile, "id" | "username" | "display_name">

interface FriendsListProps {
  following: FriendProfile[]
  followers: FriendProfile[]
}

export function FriendsList({ following, followers }: FriendsListProps) {
  return (
    <Tabs defaultValue="following" className="min-h-0">
      <TabsList>
        <TabsTrigger value="following">Following ({following.length})</TabsTrigger>
        <TabsTrigger value="followers">Followers ({followers.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="following" className="-mx-5 mt-6 min-h-0 overflow-y-auto">
        {following.length === 0 ? (
          <EmptyState title="Not following anyone yet" className="py-10" />
        ) : (
          <div className="divide-y">
            {following.map((p) => (
              <UserRow key={p.id} username={p.username} displayName={p.display_name} />
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="followers" className="-mx-5 mt-6 min-h-0 overflow-y-auto">
        {followers.length === 0 ? (
          <EmptyState title="No followers yet" className="py-10" />
        ) : (
          <div className="divide-y">
            {followers.map((p) => (
              <UserRow key={p.id} username={p.username} displayName={p.display_name} />
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  )
}
