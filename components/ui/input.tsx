"use client"

import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { useFieldControlProps } from "@/components/ui/field-control"
import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  const aria = useFieldControlProps(props)
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-none border border-input bg-transparent px-3 py-1 text-base transition-[color,box-shadow] outline-none file:mr-3 file:inline-flex file:h-7 file:cursor-pointer file:border-0 file:border-r file:border-solid file:border-rule file:bg-transparent file:pr-3 file:font-mono file:text-meta-sm file:font-semibold file:tracking-caps file:text-foreground file:uppercase placeholder:text-muted-foreground hover:not-focus-visible:border-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:[color-scheme:dark] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className,
      )}
      {...props}
      {...aria}
    />
  )
}

export { Input }
