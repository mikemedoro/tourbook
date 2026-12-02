import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Button contract — pick by intent, not by appearance.
 *
 *   default      The one commit action in a view. Max one per screen region.
 *                Save changes · Sign in · Follow
 *   signal       The app-wide primary action only: Log show, and the sign-up
 *                invitation on public pages. Orange, so use it sparingly.
 *   outline      Alternative or escape route sitting beside a primary.
 *                Cancel · Log in · Load more · Find people
 *   secondary    A toggled-ON state, not an action. Reads as "already done".
 *                Following · Selected
 *   ghost        Low-emphasis chrome: icon-only nav, row affordances.
 *   destructive  Anything that deletes. Never hand-roll with text-destructive.
 *   link         Inline text navigation only.
 *
 * Size:
 *   lg       marketing surfaces only (landing)
 *   default  page-level and form actions
 *   sm       dense contexts — list rows, card actions, the sticky navbar
 *   icon*    icon-only, matched to the neighbouring control's height
 */
const buttonVariantsBase = cva(
  // Mono caps, like the controls on a day sheet. Square: the radius token is 0.
  "group/button inline-flex shrink-0 items-center justify-center rounded-none border border-transparent bg-clip-padding font-mono text-meta-sm font-semibold tracking-caps whitespace-nowrap uppercase transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80",
        signal: "bg-signal text-primary-foreground hover:brightness-110 active:brightness-95",
        outline:
          "border-rule bg-transparent hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:brightness-110 aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Low-emphasis destructive: a Delete sitting in a form footer next to
        // Save shouldn't outshout it. The confirm inside the dialog is where
        // the weight belongs — that uses destructive-solid.
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        "destructive-solid":
          "bg-destructive text-destructive-foreground hover:brightness-[0.95] focus-visible:ring-destructive/40 active:brightness-[0.9]",
        // Ink text, signal underline: the orange is a mark, not a text colour.
        link: "font-sans text-sm font-medium tracking-normal ink-link normal-case",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 px-2 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-11 gap-2 px-5 text-meta has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariantsBase>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

/**
 * The variant classes run through cn, so a variant's border or background
 * replaces the base one instead of both landing on the element. Without this,
 * a Link styled with buttonVariants({ variant: "outline" }) kept the base
 * border-transparent and lost its outline, depending on stylesheet order.
 */
function buttonVariants(props?: Parameters<typeof buttonVariantsBase>[0]) {
  return cn(buttonVariantsBase(props))
}

export { Button, buttonVariants }
