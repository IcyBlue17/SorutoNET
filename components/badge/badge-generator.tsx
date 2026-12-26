"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Download, RotateCcw } from "lucide-react";

import { CatalogImage } from "@/components/catalog-image";
import { CopyButton } from "@/components/copy-button";
import { TitleImage } from "@/components/title-image";
import { Button } from "@/components/ui/button";
import { prefetchCatalog, useCatalog } from "@/lib/client/catalog-cache";
import { useRegion } from "@/lib/client/region-store";
import { CLASS_LABELS, DAN_LABELS } from "@/lib/catalog/kinds";
import { regionLabel } from "@/lib/catalog/regions";
import type { CollectionDetailResult } from "@/lib/catalog/collections";
import type { RegionId } from "@/lib/catalog/types";
import { buildApiPath } from "@/lib/query";
import { SITE_URL } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  CollectiblePickerModal,
  pickerListPath,
  type PickerKind,
} from "@/components/badge/collectible-picker";

const inputClass =
  "h-9 w-full rounded-xl border border-border bg-white px-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

const selectClass =
  "h-9 w-full rounded-xl border border-border bg-white px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30";

const cardClass =
  "rounded-2xl border border-border bg-white p-4 shadow-[0_1px_4px_rgba(0,0,0,0.04)] sm:p-5";

const PICKER_LABELS: Record<PickerKind, string> = {
  plate: "姓名框",
  icon: "头像",
  title: "称号",
  frame: "背景框",
};

const DEFAULT_NAME = "Player";
const DEFAULT_RATING = "15000";
const DEFAULT_STYLE = 1;
const DEFAULT_COLLECTIBLE_ID = 1;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

interface CardParams {
  name: string;
  rating: number;
  icon: number;
  plate: number;
  frame: number;
  title: number;
  region: RegionId;
  style: number;
  classRank: number | null;
  dan: number | null;
}

function buildCardPath(params: CardParams): string {
  const search = new URLSearchParams();
  search.set("name", params.name);
  search.set("rating", String(params.rating));
  search.set("icon", String(params.icon));
  search.set("plate", String(params.plate));
  search.set("frame", String(params.frame));
  search.set("title", String(params.title));
  search.set("region", params.region);
  search.set("style", String(params.style));
  if (params.classRank !== null) search.set("class", String(params.classRank));
  if (params.dan !== null) search.set("dan", String(params.dan));
  return `/api/card?${search.toString()}`;
}

function SelectedCollectible({
  kind,
  id,
  region,
}: {
  kind: PickerKind;
  id: number;
  region: RegionId;
}) {
  const { data, loading } = useCatalog<CollectionDetailResult>(
    buildApiPath(`/api/v1/collections/${kind}/${id}`, { region }),
  );
  const name = data
    ? data.name || data.detail?.name || `#${id}`
    : id === DEFAULT_COLLECTIBLE_ID
      ? "默认"
      : `#${id}`;

  return (
    <>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-neutral-50 p-1",
          kind === "icon" ? "size-12" : "h-12 w-36",
        )}
      >
        {!data && loading ? (
          <span className="block h-full w-full animate-pulse rounded bg-neutral-200/70" />
        ) : kind === "title" ? (
          <TitleImage
            name={data?.name || name}
            rarity={data?.rarity ?? "normal"}
            region={region}
            alt={name}
            sizes="160px"
          />
        ) : (
          <CatalogImage
            src={
              kind === "frame" && data?.defaultBackground
                ? data.defaultBackground
                : data?.imageUrl
            }
            alt={name}
            sizes="160px"
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-neutral-900">{name}</span>
        <span className="block font-mono text-xs text-muted-foreground">#{id}</span>
      </span>
    </>
  );
}

function PickerRow({
  kind,
  label,
  region,
  value,
  onOpen,
}: {
  kind: PickerKind;
  label: string;
  region: RegionId;
  value: number;
  onOpen: (kind: PickerKind) => void;
}) {
  const prefetch = () => prefetchCatalog(pickerListPath(kind, region, "", 1));
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <button
        type="button"
        onClick={() => onOpen(kind)}
        onPointerEnter={prefetch}
        onFocus={prefetch}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-white p-2.5 text-left transition-colors hover:border-neutral-400"
      >
        <SelectedCollectible kind={kind} id={value} region={region} />
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs text-muted-foreground">
          更换
          <ChevronRight className="size-3.5" />
        </span>
      </button>
    </div>
  );
}

export function BadgeGenerator() {
  const region = useRegion();
  const [name, setName] = useState(DEFAULT_NAME);
  const [ratingInput, setRatingInput] = useState(DEFAULT_RATING);
  const [style, setStyle] = useState<number>(DEFAULT_STYLE);
  const [plate, setPlate] = useState(DEFAULT_COLLECTIBLE_ID);
  const [icon, setIcon] = useState(DEFAULT_COLLECTIBLE_ID);
  const [title, setTitle] = useState(DEFAULT_COLLECTIBLE_ID);
  const [frame, setFrame] = useState(DEFAULT_COLLECTIBLE_ID);
  const [classRank, setClassRank] = useState<number | null>(null);
  const [dan, setDan] = useState<number | null>(null);
  const [pickerKind, setPickerKind] = useState<PickerKind | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  const rating = Math.max(0, Math.min(99999, Number.parseInt(ratingInput, 10) || 0));

  const cardPath = buildCardPath({
    name,
    rating,
    icon,
    plate,
    frame,
    title,
    region,
    style,
    classRank,
    dan,
  });
  const pngPath = `${cardPath}&format=png`;
  const debouncedPreviewPath = useDebouncedValue(cardPath, 250);
  const cardUrl = `${SITE_URL}${cardPath}`;
  const fileBase = (name.trim() || "Player").replace(/[\\/:*?"<>|]/g, "_");

  // The server-rendered preview can finish loading before hydration attaches onLoad.
  const settlePreview = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete) setLoadedSrc(img.getAttribute("src"));
  }, []);

  function reset() {
    setName(DEFAULT_NAME);
    setRatingInput(DEFAULT_RATING);
    setStyle(DEFAULT_STYLE);
    setPlate(DEFAULT_COLLECTIBLE_ID);
    setIcon(DEFAULT_COLLECTIBLE_ID);
    setTitle(DEFAULT_COLLECTIBLE_ID);
    setFrame(DEFAULT_COLLECTIBLE_ID);
    setClassRank(null);
    setDan(null);
  }

  function pickerValue(kind: PickerKind): number {
    if (kind === "plate") return plate;
    if (kind === "icon") return icon;
    if (kind === "title") return title;
    return frame;
  }

  function pickerSelect(kind: PickerKind, id: number) {
    if (kind === "plate") setPlate(id);
    else if (kind === "icon") setIcon(id);
    else if (kind === "title") setTitle(id);
    else setFrame(id);
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          舞萌DX 名片 Badge 生成器
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          选择姓名框、头像、称号与背景框，实时预览，可下载图片或复制外链 · {regionLabel(region)}
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="order-2 space-y-4 lg:order-1">
          <section className={cardClass}>
            <h2 className="text-sm font-semibold">基本信息</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                <span>昵称</span>
                <input
                  type="text"
                  maxLength={20}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="输入昵称"
                  className={inputClass}
                />
                <span className="text-[11px]">{Array.from(name).length}/20</span>
              </label>

              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                <span>DX Rating</span>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={5}
                  autoComplete="off"
                  value={ratingInput}
                  onChange={(event) =>
                    setRatingInput(event.target.value.replace(/\D/g, "").slice(0, 5))
                  }
                  onBlur={() => {
                    const clamped = Math.max(
                      0,
                      Math.min(99999, Number.parseInt(ratingInput, 10) || 0),
                    );
                    setRatingInput(String(clamped));
                  }}
                  className={inputClass}
                />
                <span className="text-[11px]">0–99999</span>
              </label>

              <div className="flex flex-col gap-1 text-xs text-muted-foreground sm:col-span-2">
                <span>样式</span>
                <div className="inline-flex w-fit items-center rounded-full border border-border bg-muted/60 p-0.5">
                  {[
                    { value: 1, label: "国际服" },
                    { value: 2, label: "国服" },
                  ].map((item) => {
                    const active = style === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStyle(item.value)}
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                          active
                            ? "bg-neutral-900 text-white"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px]">
                  国际服样式的 Rating 框配色更细，部分 CLASS / 段位素材也不同
                </span>
              </div>
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-sm font-semibold">名片元素</h2>
            <div className="mt-3 space-y-3">
              <PickerRow
                kind="plate"
                label="姓名框"
                region={region}
                value={plate}
                onOpen={setPickerKind}
              />
              <PickerRow
                kind="icon"
                label="头像"
                region={region}
                value={icon}
                onOpen={setPickerKind}
              />
              <PickerRow
                kind="title"
                label="称号"
                region={region}
                value={title}
                onOpen={setPickerKind}
              />
              <PickerRow
                kind="frame"
                label="背景框"
                region={region}
                value={frame}
                onOpen={setPickerKind}
              />
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-sm font-semibold">段位与 CLASS（可选）</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                <span>CLASS</span>
                <select
                  className={selectClass}
                  value={classRank === null ? "" : String(classRank)}
                  onChange={(event) =>
                    setClassRank(
                      event.target.value === "" ? null : Number.parseInt(event.target.value, 10),
                    )
                  }
                >
                  <option value="">不显示</option>
                  {CLASS_LABELS.map((label, n) => (
                    <option key={n} value={n}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs text-muted-foreground">
                <span>段位</span>
                <select
                  className={selectClass}
                  value={dan === null ? "" : String(dan)}
                  onChange={(event) =>
                    setDan(
                      event.target.value === "" ? null : Number.parseInt(event.target.value, 10),
                    )
                  }
                >
                  <option value="">不显示</option>
                  {DAN_LABELS.map((label, n) => (
                    <option key={n} value={n}>
                      {n === 0 && style === 1 ? "初心者" : label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <div>
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              <RotateCcw className="size-3.5" />
              重置
            </Button>
          </div>
        </div>

        <div className="order-1 space-y-3 lg:sticky lg:top-20 lg:order-2 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={settlePreview}
              src={debouncedPreviewPath}
              width={1080}
              height={464}
              alt="舞萌DX 名片预览"
              draggable={false}
              onLoad={() => setLoadedSrc(debouncedPreviewPath)}
              className={cn(
                "block h-auto w-full select-none transition-opacity duration-200",
                loadedSrc === debouncedPreviewPath ? "opacity-100" : "opacity-70",
              )}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={pngPath}
              download={`${fileBase}-maimai-card.png`}
              className="inline-flex h-7 items-center gap-1 rounded-lg bg-neutral-900 px-2.5 text-[0.8rem] font-medium whitespace-nowrap text-white transition-colors hover:bg-neutral-800"
            >
              <Download className="size-3.5" />
              下载 PNG
            </a>
            <CopyButton
              label="复制 Markdown"
              value={`![${(name.trim() || "Player").replace(/[[\]\\]/g, "\\$&")} 的舞萌DX名片](${cardUrl})`}
            />
            <CopyButton label="复制链接" value={cardUrl} />
            <a
              href={cardPath}
              download={`${fileBase}-maimai-card.svg`}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[0.8rem] font-medium whitespace-nowrap transition-colors hover:bg-muted hover:text-foreground"
            >
              下载 SVG
            </a>
            <a
              href={pngPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-[0.8rem] font-medium whitespace-nowrap transition-colors hover:bg-muted hover:text-foreground"
            >
              打开图片
            </a>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs text-muted-foreground">图片链接</div>
            <code className="block break-all rounded-xl border border-border bg-neutral-50 p-3 font-mono text-[11px] leading-relaxed text-neutral-600">
              {cardUrl}
            </code>
          </div>

          <p className="text-xs text-muted-foreground">
            收藏品数据跟随右上角的服务器切换，未选择的项目使用默认收藏品。
          </p>
        </div>
      </div>

      {pickerKind ? (
        <CollectiblePickerModal
          key={`${pickerKind}-${region}`}
          kind={pickerKind}
          label={PICKER_LABELS[pickerKind]}
          region={region}
          value={pickerValue(pickerKind)}
          onSelect={(id) => pickerSelect(pickerKind, id)}
          onClose={() => setPickerKind(null)}
        />
      ) : null}
    </div>
  );
}

export function BadgeGeneratorSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          舞萌DX 名片 Badge 生成器
        </h1>
        <div className="mx-auto mt-2 h-4 w-48 animate-pulse rounded bg-neutral-100" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="order-2 space-y-4 lg:order-1">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className={cardClass}>
              <div className="h-4 w-20 animate-pulse rounded bg-neutral-100" />
              <div className="mt-3 space-y-3">
                <div className="h-9 w-full animate-pulse rounded-xl bg-neutral-100" />
                <div className="h-9 w-full animate-pulse rounded-xl bg-neutral-100" />
              </div>
            </div>
          ))}
        </div>
        <div className="order-1 space-y-3 lg:sticky lg:top-20 lg:order-2 lg:self-start">
          <div className="aspect-[1080/464] w-full animate-pulse rounded-2xl bg-neutral-100" />
          <div className="h-7 w-64 animate-pulse rounded-lg bg-neutral-100" />
          <div className="h-20 w-full animate-pulse rounded-xl bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}
