"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";

import { cn } from "@/lib/utils";

interface CatalogImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  loading?: "lazy" | "eager";
  sizes?: string;
}

/** Next Image wrapper with a graceful fallback when a shared-pool asset is missing. */
export function CatalogImage({
  src,
  alt,
  className,
  imgClassName,
  loading = "lazy",
  sizes = "(max-width: 640px) 50vw, 240px",
}: CatalogImageProps) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === src;
  const failed = failedSrc === src;

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-muted/40 text-muted-foreground",
          className,
        )}
      >
        <ImageOff className="size-6 opacity-50" aria-hidden />
      </div>
    );
  }

  return (
    <span className={cn("relative block h-full w-full overflow-hidden", className)}>
      {!loaded ? <span aria-hidden className="img-shimmer absolute inset-0" /> : null}
      <Image
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src);
        }}
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={loading === "eager"}
        loading={loading === "eager" ? undefined : "lazy"}
        decoding="async"
        onLoad={() => setLoadedSrc(src)}
        onError={() => setFailedSrc(src)}
        className={cn(
          "object-contain transition-opacity duration-300",
          loaded ? "opacity-100" : "opacity-0",
          imgClassName,
        )}
      />
    </span>
  );
}
