"use client"

import * as React from "react"

/**
 * What a Field or FieldCell tells the control inside it: which message
 * describes it and whether it's in error. Input, Textarea and SelectTrigger
 * read this, so a form never wires aria-describedby or aria-invalid by hand.
 * Props passed straight to the control still win.
 */
type FieldControl = { describedBy?: string; invalid: boolean }

const FieldControlContext = React.createContext<FieldControl | null>(null)

export const FieldControlProvider = FieldControlContext.Provider

/** The aria props for a control, from its own props first, then its field. */
export function useFieldControlProps(props: {
  "aria-describedby"?: string
  "aria-invalid"?: React.AriaAttributes["aria-invalid"]
}) {
  const field = React.useContext(FieldControlContext)
  return {
    "aria-describedby": props["aria-describedby"] ?? field?.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (field?.invalid ? true : undefined),
  }
}
