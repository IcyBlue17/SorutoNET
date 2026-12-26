import { CatalogImage } from "@/components/catalog-image";
import { KiraFrameImage } from "@/components/kira-frame";
import { DefaultFrameImage } from "@/components/default-frame";
import { TitleImage } from "@/components/title-image";
import { RarityBadge } from "@/components/badges";
import { COLLECTION_KINDS, RARITY_LABELS } from "@/lib/catalog/kinds";
import type { CollectionEntry, RegionId } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

interface CollectionDetailViewProps {
  item: CollectionEntry;
  region: RegionId;
  headingLevel?: 1 | 2;
}

/** Shared collection detail body used by the modal and the deep-link page. */
export function CollectionDetailView({
  item,
  region,
  headingLevel = 2,
}: CollectionDetailViewProps) {
  const config = COLLECTION_KINDS[item.kind];
  const label = config?.label ?? item.kind;
  const detail = item.detail;
  const name = item.name || detail?.name || `#${item.id}`;
  const wide = item.kind === "plate" || item.kind === "frame";
  const isIcon = item.kind === "icon";
  const isTitle = item.kind === "title";
  const isKira = item.kind === "frame" && Boolean(item.effect);
  const isDefaultFrame = item.kind === "frame" && Boolean(item.defaultBackground);
  const hasImage = Boolean(
    isTitle || isKira || isDefaultFrame || (config?.hasImage && item.imageUrl),
  );
  const Heading = headingLevel === 1 ? "h1" : "h2";

  const rows: Array<[string, string]> = [];
  rows.push(["ID", String(item.id)]);
  if (detail?.genre) rows.push(["分类", detail.genre]);
  if (detail?.eventName) rows.push(["活动", detail.eventName]);
  if (detail?.releaseTagName) rows.push(["实装版本", detail.releaseTagName]);
  if (detail?.rareType) rows.push(["稀有度", `${detail.rareType}（${RARITY_LABELS[item.rarity]}）`]);
  if (detail?.eventId !== undefined) rows.push(["活动 ID", String(detail.eventId)]);
  if (detail?.isDefault || item.isDefault) rows.push(["初始持有", "是"]);
  if (item.isPseudo) rows.push(["备注", "随机选择菜单项（非收藏品实体）"]);

  const imageBlock = hasImage ? (
    <div
      className={cn(
        "shrink-0 overflow-hidden",
        isTitle
          ? "w-full sm:w-72"
          : wide
            ? "w-full"
            : isIcon
              ? "mx-auto w-36 sm:mx-0"
              : "mx-auto w-40 sm:mx-0",
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center",
          isTitle
            ? "aspect-[276/36]"
            : item.kind === "frame"
              ? "aspect-[1080/452]"
              : wide
                ? "aspect-[720/116]"
                : "aspect-square",
        )}
      >
        {isTitle ? (
          <TitleImage
            name={name}
            rarity={item.rarity}
            region={region}
            alt={name}
            loading="eager"
            sizes="288px"
          />
        ) : isKira && item.effect ? (
          <KiraFrameImage
            frameId={item.id}
            src={item.imageUrl}
            effect={item.effect}
            alt={name}
            loading="eager"
            sizes={wide ? "720px" : "200px"}
          />
        ) : isDefaultFrame && item.defaultBackground ? (
          <DefaultFrameImage
            src={item.defaultBackground}
            alt={name}
            loading="eager"
            sizes={wide ? "720px" : "200px"}
          />
        ) : (
          <CatalogImage
            src={item.imageUrl}
            alt={name}
            loading="eager"
            sizes={wide ? "720px" : isIcon ? "144px" : "200px"}
          />
        )}
      </div>
    </div>
  ) : (
    <div className="flex aspect-[4/3] w-full shrink-0 items-center justify-center p-4 text-center sm:w-56">
      <div className="space-y-2">
        {item.rarity !== "normal" ? <RarityBadge rarity={item.rarity} /> : null}
        <p className="text-base font-medium break-words">{name}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="pr-20">
        <Heading className="text-lg font-semibold tracking-tight">{name}</Heading>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-border bg-neutral-50 px-2 py-0.5 text-[11px] text-muted-foreground">
            {label}
          </span>
          {item.rarity !== "normal" ? <RarityBadge rarity={item.rarity} /> : null}
          {detail?.isDefault || item.isDefault ? (
            <span className="rounded-full border border-border bg-neutral-50 px-2 py-0.5 text-[11px] text-muted-foreground">
              初始持有
            </span>
          ) : null}
        </div>
      </div>

      {wide ? (
        <div className="space-y-4">
          {imageBlock}
          <DetailRows rows={rows} normText={detail?.normText} />
        </div>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {imageBlock}
          <div className="min-w-0 flex-1">
            <DetailRows rows={rows} normText={detail?.normText} />
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRows({ rows, normText }: { rows: Array<[string, string]>; normText?: string }) {
  return (
    <div className="space-y-3">
      {normText ? (
        <p className="text-sm leading-relaxed text-neutral-600">
          {normText}
        </p>
      ) : null}
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.map(([key, value]) => (
          <div key={key} className="min-w-0 border-b border-border/60 pb-1.5">
            <dt className="text-xs text-muted-foreground">{key}</dt>
            <dd className="mt-0.5 text-sm break-all">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
