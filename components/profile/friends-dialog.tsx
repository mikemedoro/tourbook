import { FriendsList } from "@/components/profile/friends-list"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import type { Profile } from "@/types/database"

type FriendProfile = Pick<Profile, "id" | "username" | "display_name">

interface FriendsDialogProps {
  following: FriendProfile[]
  followers: FriendProfile[]
}

export function FriendsDialog({ following, followers }: FriendsDialogProps) {
  return (
    <Dialog>
      <DialogTrigger
        nativeButton={false}
        render={<span className="cursor-pointer" />}
        className="font-mono text-meta-sm tracking-label text-muted-foreground uppercase transition-colors hover:text-foreground"
      >
        <span className="font-semibold text-foreground">{following.length}</span> following
        {" · "}
        <span className="font-semibold text-foreground">{followers.length}</span> followers
      </DialogTrigger>
      {/* Title and tabs stay put; only the list scrolls */}
      <DialogContent className="max-h-[min(var(--container-lg),calc(100dvh-2rem))] grid-rows-[auto_minmax(0,1fr)] overflow-hidden sm:max-w-md">
        <DialogTitle>Friends</DialogTitle>
        <FriendsList following={following} followers={followers} />
      </DialogContent>
    </Dialog>
  )
}
