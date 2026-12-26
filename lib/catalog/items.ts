import { DERIVED_TTL_MS, memo } from "./memo";
import { CatalogError, getModule, getPartition, getPartitionKey, mediaUrl } from "./upstream";
import type {
  KaleidxGate,
  KaleidxModule,
  MapEntry,
  MapsModule,
  RefTableModule,
  RegionId,
  TicketEntry,
  TicketsModule,
} from "./types";
import { getSongTitles } from "./music";

export interface MapDetail extends MapEntry {
  infoImageUrl: string | null;
  imageUrls: Record<string, string>;
  islandIconUrl: string | null;
  islandImageUrl: string | null;
  /** Island artwork used for display (icon, then sprite); null when the map has no island art. */
  imageUrl: string | null;
}

export type MapSummary = Pick<
  MapDetail,
  | "id"
  | "name"
  | "infoName"
  | "isCollabo"
  | "isInfinity"
  | "netOpenName"
  | "maxDistance"
  | "color"
  | "bonusMusic"
  | "infoImageUrl"
  | "imageUrl"
>;

function normalizeMap(entry: MapEntry): MapDetail {
  const imageUrls: Record<string, string> = {};
  if (entry.images && typeof entry.images === "object") {
    for (const [name, rel] of Object.entries(entry.images)) {
      const url = mediaUrl(rel);
      if (url) imageUrls[name] = url;
    }
  }
  const islandIconUrl =
    imageUrls["UI_IslandIcon.png"] ?? imageUrls["UI_IslandIcon.webp"] ?? null;
  const islandImageUrl = imageUrls["UI_Island.png"] ?? imageUrls["UI_Island.webp"] ?? null;
  return {
    ...entry,
    infoImageUrl: mediaUrl(entry.infoImage),
    imageUrls,
    islandIconUrl,
    islandImageUrl,
    imageUrl: islandIconUrl ?? islandImageUrl,
  };
}

export async function getMaps(region: RegionId): Promise<MapDetail[]> {
  const version = await getPartitionKey(region);
  return memo(`maps:${region}:${version}`, DERIVED_TTL_MS, async () => {
    const payload = await getModule<MapsModule>(region, "maps");
    const raw = payload.maps ?? {};
    return Object.values(raw)
      .filter((entry) => entry && typeof entry === "object")
      .map(normalizeMap)
      .sort((a, b) => a.id - b.id);
  });
}

export async function getMap(region: RegionId, id: number): Promise<MapDetail> {
  const maps = await getMaps(region);
  const map = maps.find((entry) => entry.id === id);
  if (!map) {
    throw new CatalogError(`未找到地图 #${id}`, { status: 404, code: "NOT_FOUND" });
  }
  return map;
}

export interface MapDetailResult {
  region: RegionId;
  map: MapDetail;
  /** musicId → title, for the bonus-music list and task/treasure references. */
  musicTitles: Record<number, string>;
}

export async function getMapDetail(region: RegionId, id: number): Promise<MapDetailResult> {
  const map = await getMap(region, id);
  const musicIds = new Set<number>();

  for (const musicId of map.bonusMusic?.musicIds ?? []) {
    if (typeof musicId === "number") musicIds.add(musicId);
  }
  for (const task of map.taskMusics ?? []) {
    if (typeof task.musicId === "number") musicIds.add(task.musicId);
  }
  for (const treasure of map.treasures ?? []) {
    for (const ref of treasure.refs ?? []) {
      if (ref.field === "MusicId" && typeof ref.id === "number") musicIds.add(ref.id);
    }
  }

  const musicTitles: Record<number, string> = {};
  if (musicIds.size > 0) {
    try {
      const titles = await getSongTitles(region);
      for (const musicId of musicIds) {
        const title = titles[musicId];
        if (title) musicTitles[musicId] = title;
      }
    } catch {
      // Map detail must stay usable even when the music module fails.
    }
  }

  return { region, map, musicTitles };
}

export async function getTickets(region: RegionId): Promise<TicketEntry[]> {
  const version = await getPartitionKey(region);
  return memo(`tickets:${region}:${version}`, DERIVED_TTL_MS, async () => {
    const payload = await getModule<TicketsModule>(region, "tickets");
    const raw = payload.items ?? {};
    return Object.values(raw)
      .filter((entry) => entry && typeof entry === "object")
      .map((entry) => ({
        ...entry,
        id: typeof entry.id === "number" ? entry.id : Number.parseInt(String(entry.id ?? "0"), 10),
      }))
      .sort((a, b) => a.id - b.id);
  });
}

export function ticketImageUrl(entry: TicketEntry): string | null {
  if (entry.image) return mediaUrl(entry.image);
  if (entry.icon) return mediaUrl(`v3/media/ticket/${entry.icon}.webp`);
  return null;
}

export async function getKaleidx(region: RegionId): Promise<KaleidxGate[]> {
  const version = await getPartitionKey(region);
  return memo(`kaleidx:${region}:${version}`, DERIVED_TTL_MS, async () => {
    const payload = await getModule<KaleidxModule>(region, "kaleidx");
    const raw = payload.gates ?? {};
    return Object.values(raw)
      .filter((gate) => gate && typeof gate === "object")
      .sort((a, b) => a.id - b.id);
  });
}

export async function getKaleidxGate(region: RegionId, id: number): Promise<KaleidxGate> {
  const gates = await getKaleidx(region);
  const gate = gates.find((entry) => entry.id === id);
  if (!gate) {
    throw new CatalogError(`未找到 KALEIDXSCOPE 门 #${id}`, {
      status: 404,
      code: "NOT_FOUND",
    });
  }
  return gate;
}

export const REF_TABLES = {
  loginBonus: { module: "ref.loginBonus", label: "签到奖励", description: "签到集章可获得的奖励" },
  closeness: { module: "ref.closeness", label: "亲密度奖励", description: "搭档亲密度提升时的奖励" },
  class: { module: "ref.class", label: "阶级表", description: "友人对战各阶级的升降点数" },
} as const;

export type RefTableName = keyof typeof REF_TABLES;

export function isRefTableName(value: string): value is RefTableName {
  return Object.prototype.hasOwnProperty.call(REF_TABLES, value);
}

export interface RefTableRow {
  key: string;
  id: number | null;
  [field: string]: unknown;
}

export async function getRefTable(
  region: RegionId,
  table: RefTableName,
): Promise<{
  region: RegionId;
  table: RefTableName;
  label: string;
  description: string;
  count: number;
  items: RefTableRow[];
}> {
  const config = REF_TABLES[table];
  const payload = await getModule<RefTableModule>(region, config.module);
  const raw = payload.items ?? {};
  const items: RefTableRow[] = Object.entries(raw)
    .filter(([, value]) => value && typeof value === "object")
    .map(([key, value]) => {
      const numericKey = Number.parseInt(key, 10);
      const idValue = (value as Record<string, unknown>).id;
      const id =
        typeof idValue === "number"
          ? idValue
          : Number.isFinite(numericKey)
            ? numericKey
            : null;
      return { ...(value as Record<string, unknown>), key, id };
    })
    .sort((a, b) => {
      if (a.id !== null && b.id !== null) return a.id - b.id;
      return a.key.localeCompare(b.key);
    });

  return {
    region,
    table,
    label: config.label,
    description: config.description,
    count: items.length,
    items,
  };
}

export interface ItemsSummary {
  region: RegionId;
  counts: {
    maps: number;
    tickets: number;
    kaleidx: number;
    loginBonus: number;
    closeness: number;
    class: number;
  };
}

export async function itemsSummary(region: RegionId): Promise<ItemsSummary> {
  const partition = await getPartition(region);
  const countOf = (name: string) => {
    const spec = partition.modules[name];
    if (!spec) return 0;
    if (typeof spec.count === "number") return spec.count;
    return 0;
  };
  return {
    region,
    counts: {
      maps: countOf("maps"),
      tickets: countOf("tickets"),
      kaleidx: countOf("kaleidx"),
      loginBonus: countOf("ref.loginBonus"),
      closeness: countOf("ref.closeness"),
      class: countOf("ref.class"),
    },
  };
}
