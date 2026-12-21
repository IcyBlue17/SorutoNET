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
  const [failed, setFailed] = useState(false);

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
    <span className={cn("relative block h-full w-full", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={loading === "eager"}
        loading={loading === "eager" ? undefined : "lazy"}
        decoding="async"
        onError={() => setFailed(true)}
        className={cn("object-contain", imgClassName)}
      />
    </span>
  );
}
