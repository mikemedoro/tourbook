"use client"

import Image from "next/image"
import { useCallback, useState } from "react"

import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { showPhotoUrl } from "@/lib/photos"
import { cn } from "@/lib/utils"

interface ShowPhotoProps {
  storagePath: string
  alt: string
  /** Crop of the inline image. The full-size view is always uncropped. */
  aspect?: "wide" | "landscape" | "square"
  /** Passed to next/image for the inline size. */
  sizes?: string
}

const aspectClasses = {
  wide: "aspect-16/10",
  landscape: "aspect-3/2",
  square: "aspect-square",
}

/**
 * A show photo, cropped inline and clicking through to the full-size image.
 * No scrim or floating icon: the zoom cursor and a focus ring say it opens.
 */
export function ShowPhoto({
  storagePath,
  alt,
  aspect = "wide",
  sizes = "(max-width: 768px) 100vw, 640px",
}: ShowPhotoProps) {
  const src = showPhotoUrl(storagePath)
  const [loaded, setLoaded] = useState(false)

  // Kick off the browser fetch on hover/focus so the image is likely cached by click time
  const preload = useCallback(() => {
    const img = new window.Image()
    img.src = src
  }, [src])

  return (
    <Dialog onOpenChange={() => setLoaded(false)}>
      <DialogTrigger
        className="group/photo relative block w-full cursor-zoom-in overflow-hidden bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
        onMouseEnter={preload}
        onFocus={preload}
        aria-label={`View full-size photo: ${alt}`}
      >
        <div className={cn("relative w-full", aspectClasses[aspect])}>
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            className="object-cover transition-transform duration-500 ease-out group-hover/photo:scale-[1.02] motion-reduce:transition-none"
          />
        </div>
      </DialogTrigger>

      <DialogContent className="overflow-hidden p-0 sm:max-w-3xl" showCloseButton={false}>
        <div className="relative aspect-4/3 max-h-[calc(100dvh-2rem)] w-full bg-muted">
          {!loaded && <div className="absolute inset-0 animate-pulse bg-muted" />}
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 768px) 100vw, 1024px"
            className={`object-contain transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
            onLoad={() => setLoaded(true)}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
