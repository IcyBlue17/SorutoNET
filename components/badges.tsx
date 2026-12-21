import { Badge } from "@/components/ui/badge";
import {
  difficultyLabel,
  DIFFICULTY_COLORS,
  musicTypeLabel,
  RARITY_LABELS,
} from "@/lib/catalog/kinds";
import type { TitleRarity } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

const RARITY_CLASSES: Record<TitleRarity, string> = {
  normal: "border-neutral-200 bg-neutral-50 text-neutral-700",
  bronze: "border-orange-200 bg-orange-50 text-orange-700",
  silver: "border-slate-200 bg-slate-50 text-slate-700",
  gold: "border-yellow-300 bg-yellow-50 text-yellow-800",
  rainbow: "border-neutral-900 bg-neutral-900 text-white",
};

export function RarityBadge({ rarity, className }: { rarity: TitleRarity; className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn("border", RARITY_CLASSES[rarity], className)}
    >
      {RARITY_LABELS[rarity]}
    </Badge>
  );
}

export function DifficultyBadge({
  difficulty,
  level,
  constant,
  className,
}: {
  difficulty: number;
  level?: string;
  constant?: number | null;
  className?: string;
}) {
  const color = DIFFICULTY_COLORS[difficulty] ?? "bg-neutral-50 text-neutral-700 border-neutral-200";
  return (
    <Badge variant="outline" className={cn("border gap-1", color, className)}>
      <span className="font-semibold">{difficultyLabel(difficulty)}</span>
      {level ? <span className="tabular-nums">{level}</span> : null}
      {constant != null && Number.isFinite(constant) ? (
        <span className="tabular-nums opacity-75">({constant.toFixed(1)})</span>
      ) : null}
    </Badge>
  );
}

const TYPE_CLASSES: Record<string, string> = {
  standard: "border-sky-200 bg-sky-50 text-sky-700",
  dx: "border-neutral-300 bg-neutral-100 text-neutral-800",
  utage: "border-amber-200 bg-amber-50 text-amber-700",
};

export function MusicTypeBadge({ type, className }: { type?: string; className?: string }) {
  const key = type ?? "standard";
  return (
    <Badge
      variant="outline"
      className={cn("border", TYPE_CLASSES[key] ?? TYPE_CLASSES.standard, className)}
    >
      {musicTypeLabel(key)}
    </Badge>
  );
}

export function TagBadge({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("border-border bg-muted/60 text-muted-foreground", className)}
    >
      {children}
    </Badge>
  );
}
