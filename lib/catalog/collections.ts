import {
  COLLECTION_KINDS,
  COLLECTION_KIND_ORDER,
  collectionKindConfig,
  pad6,
  parseRarity,
} from "./kinds";
import { memo } from "./memo";
import { isKiraFrame } from "./kira-frames";
import {
  CatalogError,
  collectionImageUrlWithPattern,
  defaultFrameBackgroundUrl,
  frameEffectUrls,
  getModule,
  getPartition,
} from "./upstream";
import type {
  CollectionDetail,
  CollectionEntry,
  CollectionFrameEffect,
  CollectionModule,
  CollectionRawItem,
  RegionId,
  TitleRarity,
} from "./types";

export interface ParsedCollection {
  kind: string;
  entries: CollectionEntry[];
  details: Map<number, CollectionDetail>;
  genres: { name: string; count: number }[];
  moduleCount: number;
}

function cleanText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function cleanBool(value: unknown): boolean | undefined {
  return typeof value === "boolean" ? value : undefined;
}

function cleanInt(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? Math.trunc(value) : undefined;
}

export function normalizeCollectionDetail(raw: unknown): CollectionDetail {
  const source = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const detail: CollectionDetail = {};
  const name = cleanText(source.name);
  const genre = cleanText(source.genre);
  const eventName = cleanText(source.eventName);
  const releaseTagName = cleanText(source.releaseTagName);
  const normText = cleanText(source.normText);
  const rareType = cleanText(source.rareType);
  if (name) detail.name = name;
  if (genre) detail.genre = genre;
  if (eventName) detail.eventName = eventName;
  if (releaseTagName) detail.releaseTagName = releaseTagName;
  if (normText) detail.normText = normText;
  if (rareType) detail.rareType = rareType;
  const isDefault = cleanBool(source.isDefault);
  if (isDefault !== undefined) detail.isDefault = isDefault;
  const isEffect = cleanBool(source.isEffect);
  if (isEffect !== undefined) detail.isEffect = isEffect;
  const eventId = cleanInt(source.eventId);
  if (eventId !== undefined) detail.eventId = eventId;
  const alwaysOpen = cleanBool(source.alwaysOpen);
  if (alwaysOpen !== undefined) detail.alwaysOpen = alwaysOpen;
  return detail;
}

function parseId(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === "string") {
    const parsed = Number.parseInt(raw.trim(), 10);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * The 「从整体中随机选择 / 从收藏中随机选择」 pseudo entries (ids 2 and 3): menu choices, not
 * items. PRiSMKit checks the Chinese 「随机」; SDGA publishes the same entries in English
 * ("Random selection from all / favorite"), so accept those too.
 */
function isPseudoMenuEntry(id: number, name: string): boolean {
  return (id === 2 || id === 3) && (name.includes("随机") || /random/i.test(name));
}

function collectionEffect(
  kind: string,
  id: number,
  detail: CollectionDetail | null,
): CollectionFrameEffect | undefined {
  if (kind !== "frame") return undefined;
  // Catalog V3 now carries FrameData.isEffect; the fixed ID list is a fallback for
  // older catalog builds that do not expose the flag yet.
  const isEffect =
    detail?.isEffect === true ||
    (detail?.isEffect === undefined && isKiraFrame(id));
  return isEffect ? frameEffectUrls(id) : undefined;
}

/**
 * Parses one `collections.<folder>` V3 module with PRiSMKit's semantics:
 * - list order preserved, first occurrence wins per id;
 * - items without `detail` stay in the list with no detail;
 * - `extraDetails` (keyed by id) are merged only for ids without a detail;
 * - image URLs come from the shared media pool (null for titles);
 * - ids 2/3 whose name contains 「随机」 are pseudo menu items;
 * - titles derive rarity from `rareType` (+ genre).
 */
export async function getCollection(region: RegionId, kind: string): Promise<ParsedCollection> {
  const config = collectionKindConfig(kind);
  if (!config) {
    throw new CatalogError(`未知的收藏品类型：${kind}`, {
      status: 400,
      code: "INVALID_KIND",
    });
  }

  return memo(`collection:${region}:${kind}`, 60_000, async () => {
  const partition = await getPartition(region);
  const payload = await getModule<CollectionModule>(region, `collections.${config.folder}`);
  const items = Array.isArray(payload.items) ? payload.items : [];

  const seen = new Set<number>();
  const entries: CollectionEntry[] = [];
  const itemDetail = new Map<number, CollectionDetail>();

  for (const raw of items) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as CollectionRawItem;
    const id = parseId(item.id);
    if (id === null || seen.has(id)) continue;
    seen.add(id);

    const name = typeof item.name === "string" ? item.name : "";
    const detail =
      item.detail && typeof item.detail === "object"
        ? normalizeCollectionDetail(item.detail)
        : null;
    if (detail) itemDetail.set(id, detail);

    const effect = collectionEffect(kind, id, detail);
    const defaultBackground =
      kind === "frame" && (id === 1 || id === 0) ? defaultFrameBackgroundUrl() : undefined;
    entries.push({
      kind,
      id,
      name,
      imageUrl: collectionImageUrlWithPattern(partition.collectionPattern, config, id),
      detail,
      ...(effect ? { effect } : {}),
      ...(defaultBackground ? { defaultBackground } : {}),
      rarity: parseRarity(detail?.rareType, detail?.genre),
      isPseudo: isPseudoMenuEntry(id, name),
      isDefault: id === 1,
    });
  }

  const details = new Map(itemDetail);
  const extra = payload.extraDetails;
  if (extra && typeof extra === "object") {
    for (const [key, rawDetail] of Object.entries(extra)) {
      const id = Number.parseInt(key, 10);
      if (!Number.isFinite(id) || details.has(id)) continue;
      details.set(id, normalizeCollectionDetail(rawDetail));
    }
  }

  const genreCounts = new Map<string, number>();
  for (const entry of entries) {
    if (entry.isPseudo) continue;
    const genre = entry.detail?.genre;
    if (!genre) continue;
    genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
  }
  const genres = [...genreCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh-Hans-CN"));

  return { kind, entries, details, genres, moduleCount: entries.length };
  });
}

export interface CollectionQuery {
  q?: string;
  genre?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
  includePseudo?: boolean;
}

export interface CollectionListResult {
  region: RegionId;
  kind: string;
  label: string;
  total: number;
  filteredTotal: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: CollectionEntry[];
  genres: { name: string; count: number }[];
}

/** Mirrors the in-app collection query: pseudo menu entries hidden by default, substring search. */
export function queryCollection(
  region: RegionId,
  collection: ParsedCollection,
  query: CollectionQuery = {},
): CollectionListResult {
  const config = COLLECTION_KINDS[collection.kind];
  const includePseudo = query.includePseudo === true;
  const q = (query.q ?? "").trim().toLowerCase();
  const genre = (query.genre ?? "").trim();
  const sort = query.sort ?? "default";

  let list = collection.entries.filter((entry) => includePseudo || !entry.isPseudo);
  const total = list.length;

  if (genre) {
    list = list.filter((entry) => entry.detail?.genre === genre);
  }
  if (q) {
    list = list.filter((entry) => {
      if (String(entry.id).includes(q)) return true;
      if (entry.name.toLowerCase().includes(q)) return true;
      if (entry.name === "") {
        const detailName = collection.details.get(entry.id)?.name;
        if (detailName && detailName.toLowerCase().includes(q)) return true;
      }
      const detail = entry.detail;
      if (!detail) return false;
      const haystack = [
        detail.name,
        detail.genre,
        detail.eventName,
        detail.releaseTagName,
        detail.normText,
        detail.rareType,
      ];
      return haystack.some((value) => value && value.toLowerCase().includes(q));
    });
  }

  if (sort === "id_asc") {
    list = [...list].sort((a, b) => a.id - b.id);
  } else if (sort === "id_desc") {
    list = [...list].sort((a, b) => b.id - a.id);
  } else if (sort === "name") {
    list = [...list].sort(
      (a, b) =>
        a.name.localeCompare(b.name, "zh-Hans-CN") || a.id - b.id,
    );
  }

  const totalPages = Math.max(1, Math.ceil(list.length / Math.max(1, query.pageSize ?? 48)));
  const requestedPage = Math.max(1, Math.floor(query.page ?? 1));
  const page = Math.min(requestedPage, totalPages);
  const rawPageSize = Math.max(1, Math.min(200, Math.floor(query.pageSize ?? 48)));
  const start = (page - 1) * rawPageSize;
  const items = list.slice(start, start + rawPageSize);

  return {
    region,
    kind: collection.kind,
    label: config.label,
    total,
    filteredTotal: list.length,
    page,
    pageSize: rawPageSize,
    totalPages,
    items,
    genres: collection.genres,
  };
}

const ALL_COLLECTION_KIND_ORDER = [
  "partner",
  "icon",
  "chara",
  "plate",
  "frame",
  "title",
] as const;

/** Cross-kind collection query used by the home page "all" view. */
export async function queryAllCollections(
  region: RegionId,
  query: CollectionQuery = {},
): Promise<CollectionListResult> {
  const collections = await Promise.all(
    ALL_COLLECTION_KIND_ORDER.map((kind) => getCollection(region, kind)),
  );
  const includePseudo = query.includePseudo === true;
  const q = (query.q ?? "").trim().toLowerCase();
  const genre = (query.genre ?? "").trim();
  const sort = query.sort ?? "default";

  let list: CollectionEntry[] = collections
    .flatMap((collection) => collection.entries)
    .filter((entry) => includePseudo || !entry.isPseudo);
  const total = list.length;

  if (genre) {
    list = list.filter((entry) => entry.detail?.genre === genre);
  }
  if (q) {
    list = list.filter((entry) => {
      if (String(entry.id).includes(q)) return true;
      if (entry.name.toLowerCase().includes(q)) return true;
      if (entry.kind.toLowerCase().includes(q)) return true;
      const config = COLLECTION_KINDS[entry.kind];
      if (config && config.label.toLowerCase().includes(q)) return true;
      const detail = entry.detail;
      if (!detail) return false;
      const haystack = [
        detail.name,
        detail.genre,
        detail.eventName,
        detail.releaseTagName,
        detail.normText,
        detail.rareType,
      ];
      return haystack.some((value) => value && value.toLowerCase().includes(q));
    });
  }

  if (sort === "id_asc") {
    list = [...list].sort((a, b) => a.id - b.id);
  } else if (sort === "id_desc") {
    list = [...list].sort((a, b) => b.id - a.id);
  } else if (sort === "name") {
    list = [...list].sort(
      (a, b) => a.name.localeCompare(b.name, "zh-Hans-CN") || a.id - b.id,
    );
  }

  const pageSize = Math.max(1, Math.min(200, Math.floor(query.pageSize ?? 48)));
  const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
  const requestedPage = Math.max(1, Math.floor(query.page ?? 1));
  const page = Math.min(requestedPage, totalPages);
  const start = (page - 1) * pageSize;
  const items = list.slice(start, start + pageSize);

  return {
    region,
    kind: "all",
    label: "全部",
    total,
    filteredTotal: list.length,
    page,
    pageSize,
    totalPages,
    items,
    genres: [],
  };
}

export async function listCollectibles(
  region: RegionId,
  kind: string,
  query: CollectionQuery = {},
): Promise<CollectionListResult> {
  const collection = await getCollection(region, kind);
  return queryCollection(region, collection, query);
}

export interface CollectionDetailResult extends CollectionEntry {
  region: RegionId;
  label: string;
  detail: CollectionDetail | null;
  rarity: TitleRarity;
}

export async function getCollectible(
  region: RegionId,
  kind: string,
  id: number,
): Promise<CollectionDetailResult> {
  const config = collectionKindConfig(kind);
  if (!config) {
    throw new CatalogError(`未知的收藏品类型：${kind}`, { status: 400, code: "INVALID_KIND" });
  }
  const collection = await getCollection(region, kind);
  const entry = collection.entries.find((item) => item.id === id);
  const detail = collection.details.get(id) ?? entry?.detail ?? null;
  if (!entry && !detail) {
    throw new CatalogError(`未找到 ${config.label} #${id}`, {
      status: 404,
      code: "NOT_FOUND",
    });
  }
  const name = entry?.name || detail?.name || `#${id}`;
  const effect = entry?.effect ?? collectionEffect(kind, id, detail);
  const defaultBackground =
    entry?.defaultBackground ??
    (kind === "frame" && (id === 1 || id === 0) ? defaultFrameBackgroundUrl() : undefined);
  return {
    region,
    kind,
    label: config.label,
    id,
    name,
    imageUrl:
      entry?.imageUrl ??
      collectionImageUrlWithPattern(
        (await getPartition(region)).collectionPattern,
        config,
        id,
      ),
    detail,
    ...(effect ? { effect } : {}),
    ...(defaultBackground ? { defaultBackground } : {}),
    rarity: parseRarity(detail?.rareType, detail?.genre),
    isPseudo: entry?.isPseudo ?? isPseudoMenuEntry(id, name),
    isDefault: entry?.isDefault ?? id === 1,
  };
}

export interface CollectionKindSummary {
  kind: string;
  folder: string;
  className: string;
  label: string;
  description: string;
  itemKind: number;
  hasImage: boolean;
  imageAspect: number;
  count: number;
  genres: { name: string; count: number }[];
  sample: { id: number; name: string; imageUrl: string | null } | null;
}

export async function collectionsSummary(region: RegionId): Promise<CollectionKindSummary[]> {
  const results = await Promise.all(
    COLLECTION_KIND_ORDER.map(async (kind) => {
      const config = COLLECTION_KINDS[kind];
      const collection = await getCollection(region, kind);
      const visible = collection.entries.filter((entry) => !entry.isPseudo);
      const sampleEntry = config.hasImage
        ? visible.find((entry) => entry.imageUrl && entry.id !== 1) ?? visible[0]
        : visible[0];
      return {
        kind,
        folder: config.folder,
        className: config.className,
        label: config.label,
        description: config.description,
        itemKind: config.itemKind,
        hasImage: config.hasImage,
        imageAspect: config.imageAspect,
        count: visible.length,
        genres: collection.genres,
        sample: sampleEntry
          ? { id: sampleEntry.id, name: sampleEntry.name, imageUrl: sampleEntry.imageUrl }
          : null,
      };
    }),
  );
  return results;
}

export { pad6 };
