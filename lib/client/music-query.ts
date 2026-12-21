"use client";

import { buildApiPath } from "./url";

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

export function musicFiltersFromSearchParams(params: URLSearchParams): MusicFilterValues {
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
