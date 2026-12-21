import Image from "next/image";

import type { RegionId, TitleRarity } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface TitleImageProps {
  name: string;
  rarity: TitleRarity;
  region: RegionId;
  alt?: string;
  className?: string;
  loading?: "lazy" | "eager";
  sizes?: string;
}

/** Game-faithful title ribbon (`UI_CMN_Shougou_*` + TMP SDF text). */
export function TitleImage({
  name,
  rarity,
  region,
  alt,
  className,
  loading = "lazy",
  sizes = "(max-width: 640px) 45vw, 220px",
}: TitleImageProps) {
  const query = new URLSearchParams({ name, rarity, region });
  return (
    <Image
      src={`/api/title?${query.toString()}`}
      alt={alt ?? name}
      width={276}
      height={36}
      sizes={sizes}
      loading={loading === "eager" ? undefined : "lazy"}
      priority={loading === "eager"}
      decoding="async"
      className={cn("block h-auto w-full select-none", className)}
      draggable={false}
    />
  );
}
