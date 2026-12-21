import type { MusicQuery } from "@/lib/catalog/music";
import { buildApiPath, type SearchParamsLike } from "./query";

export interface MusicFilterValues {
  q: string;
  type: string;
  difficulty: string;
  level: string;
  version: string;
  versionScope: string;
  genre: string;
  minConstant: string;
  maxConstant: string;
  sort: string;
}

export const DEFAULT_MUSIC_FILTERS: MusicFilterValues = {
  q: "",
  type: "",
  difficulty: "",
  level: "",
  version: "",
  versionScope: "",
  genre: "",
  minConstant: "",
  maxConstant: "",
  sort: "",
};

export function musicFiltersFromSearchParams(params: SearchParamsLike): MusicFilterValues {
  return {
    q: params.get("q") ?? "",
    type: params.get("type") ?? "",
    difficulty: params.get("difficulty") ?? "",
    level: params.get("level") ?? "",
    version: params.get("version") ?? "",
    versionScope: params.get("versionScope") ?? "",
    genre: params.get("genre") ?? "",
    minConstant: params.get("minConstant") ?? "",
    maxConstant: params.get("maxConstant") ?? "",
    sort: params.get("sort") ?? "",
  };
}

export function musicApiPath(
  region: string,
  values: MusicFilterValues,
  page: number,
  pageSize = 24,
): string {
  return buildApiPath("/api/v1/music", {
    region,
    q: values.q || undefined,
    type: values.type || undefined,
    difficulty: values.difficulty || undefined,
    level: values.level || undefined,
    version: values.version || undefined,
    versionScope: values.versionScope === "song" ? "song" : undefined,
    genre: values.genre || undefined,
    minConstant: values.minConstant || undefined,
    maxConstant: values.maxConstant || undefined,
    sort: values.sort || undefined,
    page: page > 1 ? page : undefined,
    pageSize,
  });
}

export function musicPageFromSearchParams(params: SearchParamsLike): number {
  const parsed = Number.parseInt(params.get("page") ?? "1", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export function musicQueryFromSearchParams(
  params: SearchParamsLike,
  pageSize = 24,
): MusicQuery {
  const filters = musicFiltersFromSearchParams(params);
  const page = musicPageFromSearchParams(params);
  const splitList = (value: string): string[] =>
    value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
  const toFiniteNumber = (value: string): number | undefined => {
    if (!value) return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const difficulties = splitList(filters.difficulty)
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isFinite(value));
  const levels = splitList(filters.level);
  const types = splitList(filters.type).map((value) => value.toLowerCase());
  const versions = splitList(filters.version)
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isFinite(value));
  const genres = splitList(filters.genre);

  return {
    q: filters.q || undefined,
    types,
    difficulties,
    levels,
    minConstant: toFiniteNumber(filters.minConstant),
    maxConstant: toFiniteNumber(filters.maxConstant),
    versions,
    versionScope: filters.versionScope === "song" ? "song" : "chart",
    genres,
    sort: filters.sort || undefined,
    page,
    pageSize,
  };
}
