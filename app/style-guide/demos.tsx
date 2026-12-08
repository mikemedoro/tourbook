"use client"

import { useState } from "react"
import { toast } from "sonner"

import { SortSwitch, type Sort } from "@/components/profile/archive-browser"
import { RatingFields } from "@/components/shows/rating-input"
import { SongHighlighter } from "@/components/shows/song-highlighter"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { FieldCell } from "@/components/ui/form-section"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ViewToggle } from "@/components/ui/view-toggle"

export function SelectDemo() {
  return (
    <FieldCell className="sm:w-64">
      <Label htmlFor="sg-country">Country</Label>
      <Select
        defaultValue="us"
        items={{ us: "United States", gb: "United Kingdom", de: "Germany" }}
      >
        <SelectTrigger id="sg-country" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Recent</SelectLabel>
            <SelectItem value="us">United States</SelectItem>
            <SelectItem value="gb">United Kingdom</SelectItem>
            <SelectItem value="de">Germany</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </FieldCell>
  )
}

export function SwitchDemo() {
  const [on, setOn] = useState(true)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-6 sm:justify-start">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="sg-private">Private profile</Label>
          <p id="sg-private-desc" className="text-sm text-muted-foreground">
            Only you can see your profile and shows.
          </p>
        </div>
        <Switch
          id="sg-private"
          aria-describedby="sg-private-desc"
          checked={on}
          onCheckedChange={setOn}
        />
      </div>
      <div className="flex items-center gap-4">
        <Switch aria-label="Off example" checked={false} />
        <Switch aria-label="Small example" size="sm" defaultChecked />
        <Switch aria-label="Disabled example" disabled />
        <span className="type-label">Off · small · disabled</span>
      </div>
    </div>
  )
}

export function SortDemo() {
  const [sort, setSort] = useState<Sort>("newest")
  return <SortSwitch value={sort} onChange={setSort} />
}

export function ViewToggleDemo() {
  const [view, setView] = useState<"following" | "everyone">("following")
  return (
    <ViewToggle
      aria-label="Showing"
      items={[
        { value: "following", label: "Following" },
        { value: "everyone", label: "Everyone" },
      ]}
      value={view}
      onChange={setView}
    />
  )
}

export function TabsDemo() {
  return (
    <Tabs defaultValue="following">
      <TabsList>
        <TabsTrigger value="following">Following (12)</TabsTrigger>
        <TabsTrigger value="followers">Followers (31)</TabsTrigger>
      </TabsList>
      <TabsContent value="following" className="text-muted-foreground">
        People you follow.
      </TabsContent>
      <TabsContent value="followers" className="text-muted-foreground">
        People who follow you.
      </TabsContent>
    </Tabs>
  )
}

export function OverlayDemos() {
  return (
    <div className="flex flex-wrap gap-3">
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Dialog</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Following</DialogTitle>
            <DialogDescription>12 people. Their shows appear in your feed.</DialogDescription>
          </DialogHeader>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="destructive" />}>
          Alert dialog
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this show?</AlertDialogTitle>
            <AlertDialogDescription>
              The setlist, ratings, notes and photos go with it. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction variant="destructive-solid">Delete show</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" />}>Menu</DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>@mike</DropdownMenuLabel>
            <DropdownMenuItem>Your profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">Log out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet>
        <SheetTrigger render={<Button variant="outline" />}>Sheet</SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Narrow your shows by year or city.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>

      <Button variant="outline" onClick={() => toast.success("Show logged.")}>
        Toast
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.error("Couldn’t reach setlist.fm. Try again in a minute.")}
      >
        Error toast
      </Button>
    </div>
  )
}

export function RatingInputDemo() {
  const [overall, setOverall] = useState(4)
  const [sound, setSound] = useState(5)
  const [setlist, setSetlist] = useState(0)
  const [venue, setVenue] = useState(3)
  const [crowd, setCrowd] = useState(4)
  return (
    <RatingFields
      fields={[
        { label: "Overall", value: overall, onChange: setOverall },
        { label: "Sound", value: sound, onChange: setSound },
        { label: "Setlist", value: setlist, onChange: setSetlist },
        { label: "Venue", value: venue, onChange: setVenue },
        { label: "Crowd", value: crowd, onChange: setCrowd },
      ]}
    />
  )
}

export function HighlighterDemo() {
  const [on, setOn] = useState(new Set(["Change"]))
  return (
    <SongHighlighter
      songs={["Simulation Swarm", "Change", "Not", "Vampire Empire"].map((name, i) => ({
        key: name,
        name,
        isEncore: i === 3,
      }))}
      highlighted={on}
      onToggle={(k) =>
        setOn((prev) => {
          const next = new Set(prev)
          if (next.has(k)) next.delete(k)
          else next.add(k)
          return next
        })
      }
    />
  )
}
