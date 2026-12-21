import { isCollectionKind } from "@/lib/catalog/kinds";
import type { CollectionQuery } from "@/lib/catalog/collections";
import { buildApiPath, type SearchParamsLike } from "./query";

export interface CollectionQueryState {
  kind: string;
  q: string;
  genre: string;
  sort: string;
  page: number;
}

export function collectionApiPath(region: string, state: CollectionQueryState): string {
  return buildApiPath("/api/v1/collections", {
    region,
    kind: state.kind,
    q: state.q || undefined,
    genre: state.kind === "all" ? undefined : state.genre || undefined,
    sort: state.sort === "default" ? undefined : state.sort,
    page: state.page > 1 ? state.page : undefined,
    pageSize: 48,
  });
}

export function collectionQueryStateFromSearchParams(
  params: SearchParamsLike,
): CollectionQueryState {
  const kindParam = params.get("kind");
  const kind = kindParam && isCollectionKind(kindParam) ? kindParam : "all";
  const q = params.get("q") ?? "";
  const genre = params.get("genre") ?? "";
  const sort = params.get("sort") ?? "default";
  const parsed = Number.parseInt(params.get("page") ?? "1", 10);
  const page = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  return { kind, q, genre, sort, page };
}

export function collectionQueryOptions(
  kind: string,
  state: CollectionQueryState,
): CollectionQuery {
  return {
    q: state.q || undefined,
    genre: kind === "all" ? undefined : state.genre || undefined,
    sort: state.sort === "default" ? undefined : state.sort,
    page: state.page,
    pageSize: 48,
    includePseudo: false,
  };
}
