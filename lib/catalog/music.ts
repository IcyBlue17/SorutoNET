import { DERIVED_TTL_MS, expireMemoWithin, memo } from "./memo";
import {
  CatalogError,
  getModule,
  getPartition,
  getPartitionKey,
  jacketUrlWithPattern,
  mediaUrl,
} from "./upstream";
import { normalizeSearchText } from "../search-text";
import type {
  AliasModule,
  ChartModuleEntry,
  ChartModuleSong,
  ChartsModule,
  ChartNotes,
  MusicModule,
  MusicVersion,
  RegionId,
  SongChart,
  SongChartDetail,
  SongDetail,
  SongRaw,
} from "./types";

/* ------------------------------------------------------------------ */
/* Version table                                                       */
/* ------------------------------------------------------------------ */

export interface VersionTable {
  entries: MusicVersion[];
  /** Release owning [songVersion]: the entry with the largest `version <= songVersion`. */
  of(songVersion?: number | null): MusicVersion | null;
  groupOf(songVersion?: number | null): number;
  nameOfGroup(group: number): string;
}

export function buildVersionTable(versions: MusicVersion[]): VersionTable {
  const byVersion = new Map<number, MusicVersion>();
  for (const entry of versions) {
    if (!entry || typeof entry.version !== "number" || !Number.isFinite(entry.version)) continue;
    byVersion.set(entry.version, {
      id: typeof entry.id === "number" ? entry.id : 0,
      title: typeof entry.title === "string" ? entry.title : "",
      version: entry.version,
    });
  }
  const entries = [...byVersion.values()].sort((a, b) => a.version - b.version);

  const of = (songVersion?: number | null): MusicVersion | null => {
    if (songVersion == null || entries.length === 0 || entries[0].version > songVersion) return null;
    let lo = 0;
    let hi = entries.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (entries[mid].version <= songVersion) lo = mid;
      else hi = mid - 1;
    }
    return entries[lo];
  };

  return {
    entries,
    of,
    groupOf: (songVersion) => of(songVersion)?.version ?? 0,
    nameOfGroup: (group) => {
      if (!group) return "未知版本";
      return entries.find((entry) => entry.version === group)?.title ?? "未知版本";
    },
  };
}

export function splitMusicId(musicId: number): {
  songId: number;
  type: "standard" | "dx" | "utage";
} {
  if (musicId >= 100000) return { songId: musicId, type: "utage" };
  if (musicId >= 10000) return { songId: musicId - 10000, type: "dx" };
  return { songId: musicId, type: "standard" };
}

/* ------------------------------------------------------------------ */
/* Notes + chart helpers                                               */
/* ------------------------------------------------------------------ */

function normalizeNotes(raw: unknown): ChartNotes | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const source = raw as Record<string, unknown>;
  const notes: ChartNotes = {};
  for (const key of ["tap", "hold", "slide", "touch", "break", "total"] as const) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) notes[key] = value;
  }
  const computedTotal =
    notes.total ??
    (notes.tap ?? 0) + (notes.hold ?? 0) + (notes.slide ?? 0) + (notes.touch ?? 0) + (notes.break ?? 0);
  if (computedTotal > 0) notes.total = computedTotal;
  return Object.keys(notes).length > 0 ? notes : undefined;
}

/**
 * Normalises a displayed level (e.g. `12`, `12+`, `12?`, `13+?`) to its canonical token
 * (`12`, `12+`, `13+`), stripping Utage's `?`. Returns null for unknown/malformed values.
 */
export function normalizeDisplayLevel(raw: string | null | undefined): string | null {
  let text = (raw ?? "").trim();
  while (text.endsWith("?") || text.endsWith("？")) text = text.slice(0, -1).trimEnd();
  if (!text) return null;
  const plus = text.endsWith("+") || text.endsWith("＋");
  const digits = plus ? text.slice(0, -1).trimEnd() : text;
  if (!/^\d+$/.test(digits)) return null;
  const base = Number.parseInt(digits, 10);
  if (!Number.isFinite(base) || base <= 0) return null;
  return plus ? `${base}+` : `${base}`;
}

export const UNKNOWN_LEVEL = "?";

const DIFFICULTY_ORDER: Record<number, number> = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 10: 5 };

function difficultySortKey(diff: number): number {
  return DIFFICULTY_ORDER[diff] ?? 100 + diff;
}

/* ------------------------------------------------------------------ */
/* Catalog assembly                                                    */
/* ------------------------------------------------------------------ */

export interface MusicCatalog {
  region: RegionId;
  versions: MusicVersion[];
  table: VersionTable;
  songs: SongDetail[];
  byMusicId: Map<number, SongDetail>;
  bySongId: Map<number, SongDetail[]>;
  aliases: Map<number, string[]>;
}

function normalizeAliases(payload: AliasModule | null): Map<number, string[]> {
  const normalized = new Map<number, string[]>();
  const items = payload?.items;
  if (!items || typeof items !== "object") return normalized;
  for (const [key, rawAliases] of Object.entries(items)) {
    const id = Number.parseInt(key, 10);
    if (!Number.isFinite(id) || !Array.isArray(rawAliases)) continue;
    const songId = splitMusicId(id).songId;
    const existing = normalized.get(songId);
    const seen = new Set(existing ?? []);
    const list = existing ? [...existing] : [];
    for (const raw of rawAliases) {
      if (typeof raw !== "string") continue;
      const alias = raw.trim();
      if (!alias || seen.has(alias)) continue;
      seen.add(alias);
      list.push(alias);
    }
    if (list.length > 0) normalized.set(songId, list);
  }
  return normalized;
}

function mergeChart(
  song: SongRaw,
  chart: SongChart,
  chartInfo: ChartModuleEntry | undefined,
  table: VersionTable,
): SongChartDetail {
  const type = song.type ?? splitMusicId(song.musicId).type;
  const constant =
    typeof chart.constant === "number"
      ? chart.constant
      : typeof chartInfo?.constant === "number"
        ? chartInfo.constant
        : undefined;
  const levelValue =
    typeof chart.levelValue === "number"
      ? chart.levelValue
      : typeof chartInfo?.levelValue === "number"
        ? chartInfo.levelValue
        : type === "utage"
          ? null
          : (constant ?? null);

  const detail: SongChartDetail = {
    difficulty: chart.difficulty,
    level: typeof chart.level === "string" ? chart.level : String(chart.level ?? ""),
    levelDecimal:
      typeof chart.levelDecimal === "number" ? chart.levelDecimal : chartInfo?.levelDecimal,
    constant,
    levelValue,
    version: chart.version,
    versionTitle: table.of(chart.version)?.title,
    designer: chart.designer ?? chartInfo?.designer,
    maxNotes: chart.maxNotes ?? chartInfo?.maxNotes,
    notes: normalizeNotes(chart.notes) ?? normalizeNotes(chartInfo?.notes),
    combinedNotes: normalizeNotes(chartInfo?.combinedNotes),
    bpmMin: chartInfo?.bpmMin,
    bpmMax: chartInfo?.bpmMax,
    durationSec: chartInfo?.durationSec,
    files: Array.isArray(chartInfo?.files) ? chartInfo.files : undefined,
    filesSha256: Array.isArray(chartInfo?.filesSha256) ? chartInfo.filesSha256 : undefined,
    isBuddy: chart.isBuddy ?? chartInfo?.isBuddy,
  };
  if (chartInfo?.notes && !detail.notes) detail.notes = normalizeNotes(chartInfo.notes);
  return detail;
}

async function loadMusicModule(region: RegionId): Promise<MusicModule> {
  const payload = await getModule<MusicModule>(region, "music");
  if (!Array.isArray(payload.songs) || payload.songs.length === 0) {
    throw new CatalogError("V3 乐曲模块缺少 songs", { status: 502, code: "BAD_MODULE" });
  }
  return payload;
}

export async function getSongTitles(region: RegionId): Promise<Record<number, string>> {
  const version = await getPartitionKey(region);
  return memo(`song-titles:${region}:${version}`, DERIVED_TTL_MS, async () => {
    const payload = await loadMusicModule(region);
    const titles: Record<number, string> = {};
    for (const song of payload.songs ?? []) {
      if (!song || typeof song !== "object") continue;
      const musicId = typeof song.musicId === "number" ? song.musicId : song.id;
      const title = typeof song.title === "string" ? song.title : "";
      if (typeof musicId === "number") titles[musicId] = title;
      if (typeof song.songId === "number" && titles[song.songId] === undefined) {
        titles[song.songId] = title;
      }
    }
    return titles;
  });
}

export async function getMusicCatalog(region: RegionId): Promise<MusicCatalog> {
  const version = await getPartitionKey(region);
  const key = `music:${region}:${version}`;
  return memo(key, DERIVED_TTL_MS, async () => {
    const partition = await getPartition(region);
    let partial = false;
    const optionalModule = <T>(name: string): Promise<T | null> =>
      getModule<T>(region, name).catch((error: unknown) => {
        // A module missing from the manifest is final; anything else is a transient failure.
        if (!(error instanceof CatalogError && error.code === "MODULE_NOT_FOUND")) partial = true;
        return null;
      });
    const [music, aliasesModule, chartsModule] = await Promise.all([
      loadMusicModule(region),
      optionalModule<AliasModule>("aliases"),
      optionalModule<ChartsModule>("charts"),
    ]);
    if (partial) expireMemoWithin(key, 60_000);

    const versionsRaw = Array.isArray(music.versions) ? music.versions : [];
    const table = buildVersionTable(versionsRaw);
    const aliases = normalizeAliases(aliasesModule);
    const chartsItems = chartsModule?.items ?? {};

    const songs: SongDetail[] = [];
    const byMusicId = new Map<number, SongDetail>();
    const bySongId = new Map<number, SongDetail[]>();

    for (const raw of music.songs ?? []) {
      if (!raw || typeof raw !== "object") continue;
      const musicId = typeof raw.musicId === "number" ? raw.musicId : raw.id;
      if (typeof musicId !== "number" || !Number.isFinite(musicId)) continue;
      const split = splitMusicId(musicId);
      const songId = typeof raw.songId === "number" ? raw.songId : split.songId;
      const type = typeof raw.type === "string" ? raw.type : split.type;

      const chartInfoSong: ChartModuleSong | undefined =
        chartsItems[String(musicId)] ?? chartsItems[String(raw.id)];
      const chartInfos = chartInfoSong?.charts ?? {};

      const charts = (Array.isArray(raw.charts) ? raw.charts : [])
        .filter((chart) => chart && typeof chart.difficulty === "number")
        .map((chart) => mergeChart({ ...raw, type }, chart, chartInfos[String(chart.difficulty)], table))
        .sort(
          (a, b) =>
            difficultySortKey(a.difficulty) - difficultySortKey(b.difficulty),
        );

      const constants = charts
        .map((chart) => chart.levelValue)
        .filter((value): value is number => typeof value === "number" && Number.isFinite(value));
      const maxConstant = constants.length > 0 ? Math.max(...constants) : null;

      const detail: SongDetail = {
        id: typeof raw.id === "number" ? raw.id : musicId,
        musicId,
        songId,
        title: typeof raw.title === "string" ? raw.title : "",
        artist: typeof raw.artist === "string" ? raw.artist : "",
        genre: typeof raw.genre === "string" ? raw.genre : "",
        type,
        bpm: typeof raw.bpm === "number" ? raw.bpm : chartInfoSong?.bpm,
        version: typeof raw.version === "number" ? raw.version : undefined,
        versionTitle: table.of(typeof raw.version === "number" ? raw.version : undefined)?.title,
        lockType: typeof raw.lockType === "number" ? raw.lockType : undefined,
        lockName: typeof raw.lockName === "string" ? raw.lockName : undefined,
        disabled: raw.disabled === true,
        eventName: typeof raw.eventName === "string" ? raw.eventName : undefined,
        alwaysOpen: raw.alwaysOpen === true ? true : undefined,
        jacketUrl: jacketUrlWithPattern(partition.jacketPattern, songId, raw.jacket),
        audioUrl: mediaUrl(raw.audio),
        aliases: aliases.get(songId) ?? [],
        charts,
        maxConstant,
      };

      songs.push(detail);
      byMusicId.set(musicId, detail);
      if (detail.id !== musicId) byMusicId.set(detail.id, detail);
      const group = bySongId.get(songId);
      if (group) group.push(detail);
      else bySongId.set(songId, [detail]);
    }

    songs.sort((a, b) => a.musicId - b.musicId);
    for (const group of bySongId.values()) group.sort((a, b) => a.musicId - b.musicId);

    return {
      region,
      versions: table.entries,
      table,
      songs,
      byMusicId,
      bySongId,
      aliases,
    };
  });
}

/* ------------------------------------------------------------------ */
/* Search (mirrors xaleid MusicInfo.matchText + SongSearchFilter)      */
/* ------------------------------------------------------------------ */

interface MatchResult {
  rank: number;
  alias: string | null;
}

const songMatchText = new WeakMap<
  SongDetail,
  { title: string; artist: string; aliases: string[] }
>();

function matchTextOf(song: SongDetail): { title: string; artist: string; aliases: string[] } {
  let cached = songMatchText.get(song);
  if (!cached) {
    cached = {
      title: normalizeSearchText(song.title),
      artist: normalizeSearchText(song.artist),
      aliases: song.aliases.map((alias) => normalizeSearchText(alias)),
    };
    songMatchText.set(song, cached);
  }
  return cached;
}

function matchSongText(song: SongDetail, q: string): MatchResult | null {
  if (!q) return { rank: 5, alias: null };
  const musicIdStr = String(song.musicId);
  const songIdStr = String(song.songId);
  const aliases = song.aliases;
  const { title, artist, aliases: lowerAliases } = matchTextOf(song);

  const matchedAlias = (): string | null => {
    if (!q || title.includes(q)) return null;
    let firstContains = -1;
    for (let i = 0; i < lowerAliases.length; i++) {
      if (lowerAliases[i] === q) return aliases[i];
      if (firstContains === -1 && lowerAliases[i].includes(q)) firstContains = i;
    }
    return firstContains === -1 ? null : aliases[firstContains];
  };

  if (musicIdStr === q || songIdStr === q) return { rank: 0, alias: matchedAlias() };
  if (title === q) return { rank: 1, alias: null };

  let firstContains = -1;
  for (let i = 0; i < lowerAliases.length; i++) {
    const alias = lowerAliases[i];
    if (alias === q) {
      return { rank: 1, alias: title.includes(q) ? null : aliases[i] };
    }
    if (firstContains === -1 && alias.includes(q)) firstContains = i;
  }
  if (title.startsWith(q)) return { rank: 2, alias: null };
  if (title.includes(q)) return { rank: 3, alias: null };
  if (firstContains !== -1) return { rank: 4, alias: aliases[firstContains] };
  if (artist.includes(q)) return { rank: 5, alias: null };
  if (q.length >= 2 && (musicIdStr.startsWith(q) || songIdStr.startsWith(q))) {
    return { rank: 6, alias: null };
  }
  return null;
}

export interface MusicQuery {
  q?: string;
  types?: string[];
  difficulties?: number[];
  levels?: string[];
  minConstant?: number;
  maxConstant?: number;
  versions?: number[];
  versionScope?: "chart" | "song";
  genres?: string[];
  sort?: string;
  page?: number;
  pageSize?: number;
  includeDisabled?: boolean;
}

export interface MusicListResult {
  region: RegionId;
  total: number;
  filteredTotal: number;
  page: number;
  pageSize: number;
  totalPages: number;
  items: Array<
    SongDetail & {
      matchRank?: number;
      matchedAlias?: string | null;
    }
  >;
}

const CONSTANT_EPS = 1e-9;

function chartMatchesCriteria(
  chart: SongChartDetail,
  song: SongDetail,
  query: NormalizedMusicQuery,
  table: VersionTable,
): boolean {
  if (query.difficulties.length > 0 && !query.difficulties.includes(chart.difficulty)) {
    return false;
  }

  if (query.levels.length > 0) {
    const normalized = normalizeDisplayLevel(chart.level);
    const token = normalized ?? UNKNOWN_LEVEL;
    if (!query.levels.includes(token)) return false;
  }

  if (query.minConstant !== undefined || query.maxConstant !== undefined) {
    const value = chart.levelValue;
    if (value === null || value === undefined || !Number.isFinite(value)) return false;
    if (query.minConstant !== undefined && value + CONSTANT_EPS < query.minConstant) return false;
    if (query.maxConstant !== undefined && value - CONSTANT_EPS > query.maxConstant) return false;
  }

  if (query.versions.length > 0 && query.versionScope === "chart") {
    const group = table.groupOf(chart.version ?? song.version);
    if (!query.versions.includes(group)) return false;
  }

  return true;
}

interface NormalizedMusicQuery {
  q: string;
  types: string[];
  difficulties: number[];
  levels: string[];
  minConstant?: number;
  maxConstant?: number;
  versions: number[];
  versionScope: "chart" | "song";
  genres: string[];
  sort: string;
  page: number;
  pageSize: number;
  includeDisabled: boolean;
}

const nameCollator = new Intl.Collator("zh-Hans-CN");

function normalizeQuery(query: MusicQuery): NormalizedMusicQuery {
  return {
    q: normalizeSearchText((query.q ?? "").trim()),
    types: (query.types ?? []).map((t) => t.toLowerCase()),
    difficulties: (query.difficulties ?? []).filter((d) => Number.isFinite(d)),
    levels: (query.levels ?? [])
      .map((level) =>
        level === UNKNOWN_LEVEL ? UNKNOWN_LEVEL : (normalizeDisplayLevel(level) ?? level),
      )
      .filter(Boolean),
    minConstant: query.minConstant,
    maxConstant: query.maxConstant,
    versions: (query.versions ?? []).filter((v) => Number.isFinite(v)),
    versionScope: query.versionScope === "song" ? "song" : "chart",
    genres: (query.genres ?? []).filter(Boolean),
    sort: query.sort ?? (query.q ? "relevance" : "musicId"),
    page: Math.max(1, Math.floor(query.page ?? 1)),
    pageSize: Math.max(1, Math.min(200, Math.floor(query.pageSize ?? 24))),
    includeDisabled: query.includeDisabled === true,
  };
}

export function queryMusicCatalog(catalog: MusicCatalog, rawQuery: MusicQuery = {}): MusicListResult {
  const query = normalizeQuery(rawQuery);
  const table = catalog.table;

  const hasChartCriteria =
    query.difficulties.length > 0 ||
    query.levels.length > 0 ||
    query.minConstant !== undefined ||
    query.maxConstant !== undefined ||
    (query.versions.length > 0 && query.versionScope === "chart");

  const scored: Array<{ song: SongDetail; rank: number; alias: string | null }> = [];

  for (const song of catalog.songs) {
    if (!query.includeDisabled && song.disabled) continue;

    if (query.types.length > 0 && !query.types.includes(song.type.toLowerCase())) continue;
    if (query.genres.length > 0 && !query.genres.includes(song.genre)) continue;

    if (query.versions.length > 0 && query.versionScope === "song") {
      const group = table.groupOf(song.version);
      if (!query.versions.includes(group)) continue;
    }

    if (hasChartCriteria) {
      if (song.charts.length === 0) {
        if (
          query.difficulties.length > 0 ||
          query.minConstant !== undefined ||
          query.maxConstant !== undefined
        ) {
          continue;
        }
        if (query.levels.length > 0 && !query.levels.includes(UNKNOWN_LEVEL)) continue;
        if (
          query.versions.length > 0 &&
          query.versionScope === "chart" &&
          !query.versions.includes(table.groupOf(song.version))
        ) {
          continue;
        }
      } else if (
        !song.charts.some((chart) => chartMatchesCriteria(chart, song, query, table))
      ) {
        continue;
      }
    }

    let rank = 5;
    let alias: string | null = null;
    if (query.q) {
      const match = matchSongText(song, query.q);
      if (!match) continue;
      rank = match.rank;
      alias = match.alias;
    }
    scored.push({ song, rank, alias });
  }

  switch (query.sort) {
    case "relevance":
      scored.sort(
        (a, b) =>
          (query.q ? a.rank - b.rank : 0) || a.song.musicId - b.song.musicId,
      );
      break;
    case "title":
      scored.sort(
        (a, b) =>
          nameCollator.compare(a.song.title, b.song.title) ||
          a.song.musicId - b.song.musicId,
      );
      break;
    case "constant":
      scored.sort((a, b) => {
        const av = a.song.maxConstant;
        const bv = b.song.maxConstant;
        if (av === null && bv === null) return a.song.musicId - b.song.musicId;
        if (av === null) return 1;
        if (bv === null) return -1;
        return bv - av || a.song.musicId - b.song.musicId;
      });
      break;
    case "version":
      scored.sort(
        (a, b) =>
          (b.song.version ?? 0) - (a.song.version ?? 0) ||
          a.song.musicId - b.song.musicId,
      );
      break;
    case "musicId":
    default:
      scored.sort(
        (a, b) =>
          (query.q ? a.rank - b.rank : 0) || a.song.musicId - b.song.musicId,
      );
      break;
  }

  const total = scored.length;
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const page = Math.min(query.page, totalPages);
  const start = (page - 1) * query.pageSize;
  const items = scored.slice(start, start + query.pageSize).map(({ song, rank, alias }) => ({
    ...song,
    ...(query.q ? { matchRank: rank, matchedAlias: alias } : {}),
  }));

  return {
    region: catalog.region,
    total,
    filteredTotal: total,
    page,
    pageSize: query.pageSize,
    totalPages,
    items,
  };
}

export async function listMusic(
  region: RegionId,
  query: MusicQuery = {},
): Promise<MusicListResult> {
  const catalog = await getMusicCatalog(region);
  return queryMusicCatalog(catalog, query);
}

export interface MusicFacets {
  total: number;
  genres: { name: string; count: number }[];
  types: { name: string; count: number }[];
  versions: { version: number; title: string; count: number }[];
  difficulties: number[];
  levels: string[];
}

export function musicFacets(catalog: MusicCatalog): MusicFacets {
  const genreCounts = new Map<string, number>();
  const typeCounts = new Map<string, number>();
  const versionCounts = new Map<number, number>();
  const difficulties = new Set<number>();
  const levels = new Set<string>();

  for (const song of catalog.songs) {
    if (song.genre) genreCounts.set(song.genre, (genreCounts.get(song.genre) ?? 0) + 1);
    const type = song.type || "standard";
    typeCounts.set(type, (typeCounts.get(type) ?? 0) + 1);
    const group = catalog.table.groupOf(song.version);
    versionCounts.set(group, (versionCounts.get(group) ?? 0) + 1);
    for (const chart of song.charts) {
      difficulties.add(chart.difficulty);
      const normalized = normalizeDisplayLevel(chart.level);
      if (normalized) levels.add(normalized);
      else levels.add(UNKNOWN_LEVEL);
    }
  }

  return {
    total: catalog.songs.filter((song) => !song.disabled).length,
    genres: [...genreCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || nameCollator.compare(a.name, b.name)),
    types: [...typeCounts.entries()].map(([name, count]) => ({ name, count })),
    versions: catalog.versions.map((version) => ({
      version: version.version,
      title: version.title,
      count: versionCounts.get(version.version) ?? 0,
    })),
    difficulties: [...difficulties].sort((a, b) => difficultySortKey(a) - difficultySortKey(b)),
    levels: [...levels].sort((a, b) => compareDisplayLevels(a, b)),
  };
}

/** Natural ascending comparator for canonical display levels (`12 < 12+ < 13`), `?` last. */
export function compareDisplayLevels(a: string, b: string): number {
  if (a === b) return 0;
  if (a === UNKNOWN_LEVEL) return 1;
  if (b === UNKNOWN_LEVEL) return -1;
  const parse = (value: string): [number, number] | null => {
    const plus = value.endsWith("+");
    const base = Number.parseInt(plus ? value.slice(0, -1) : value, 10);
    if (!Number.isFinite(base)) return null;
    return [base, plus ? 1 : 0];
  };
  const pa = parse(a);
  const pb = parse(b);
  if (pa && pb) return pa[0] - pb[0] || pa[1] - pb[1];
  if (pa) return -1;
  if (pb) return 1;
  return a.localeCompare(b);
}

export async function getSong(region: RegionId, id: number): Promise<SongDetail> {
  const catalog = await getMusicCatalog(region);
  const exact = catalog.byMusicId.get(id);
  if (exact) return exact;
  const group = catalog.bySongId.get(id);
  if (group && group.length > 0) {
    // Prefer the standard chart family when a raw song id was requested.
    return group.find((song) => song.type === "standard") ?? group[0];
  }
  throw new CatalogError(`未找到乐曲 #${id}`, { status: 404, code: "NOT_FOUND" });
}
