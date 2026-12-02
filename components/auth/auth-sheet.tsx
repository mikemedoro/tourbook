import { Frame, FrameBar } from "@/components/ui/frame"

/**
 * The framed sheet that login, sign-up and onboarding share: a strip naming
 * the step, a headliner and one line under it, the form, then an optional
 * ruled footer (the "No Tourbook yet?" switch between login and sign-up).
 */
export function AuthSheet({
  label,
  title,
  description,
  footer,
  children,
}: {
  label: string
  title: string
  description: string
  footer?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Frame aria-labelledby="auth-title">
      <FrameBar>
        <span className="type-label">{label}</span>
      </FrameBar>

      <div className="flex flex-col gap-6 px-4 pt-8 pb-6 sm:px-6">
        <div className="flex flex-col gap-2">
          <h1 id="auth-title" className="type-headliner text-4xl">
            {title}
          </h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {children}
      </div>

      {footer && (
        <p className="border-t px-4 py-4 text-sm text-muted-foreground sm:px-6">{footer}</p>
      )}
    </Frame>
  )
}

/** A hairline either side of "or", between Google and the email form. */
export function OrDivider() {
  return (
    <div className="flex items-center gap-3" aria-hidden="true">
      <span className="h-px flex-1 bg-border" />
      <span className="type-label">or</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  )
}
