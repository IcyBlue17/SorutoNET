"use client";

import { useEffect, useSyncExternalStore } from "react";

type CatalogEntry = {
  status: "loading" | "success" | "error";
  data?: unknown;
  error?: string;
  updatedAt: number;
  ttl: number;
};

const DEFAULT_TTL = 10 * 60 * 1000;

const entries = new Map<string, CatalogEntry>();
const inflight = new Map<string, Promise<unknown>>();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribeCatalog(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshotFor(path: string | null): CatalogEntry | undefined {
  return path ? entries.get(path) : undefined;
}

export function loadCatalog<T>(
  path: string,
  options: { ttlMs?: number; force?: boolean } = {},
): Promise<T> {
  const ttl = options.ttlMs ?? DEFAULT_TTL;
  const existing = entries.get(path);
  if (
    !options.force &&
    existing?.status === "success" &&
    Date.now() - existing.updatedAt < existing.ttl
  ) {
    return Promise.resolve(existing.data as T);
  }

  const pending = inflight.get(path);
  if (pending) return pending as Promise<T>;

  if (!existing || existing.status !== "success") {
    entries.set(path, {
      status: "loading",
      updatedAt: existing?.updatedAt ?? 0,
      ttl,
    });
    emit();
  }

  const promise = fetch(path, { headers: { accept: "application/json" } })
    .then(async (response) => {
      const json = (await response.json()) as {
        ok?: boolean;
        data?: unknown;
        error?: { message?: string };
      };
      if (!response.ok || !json.ok) {
        throw new Error(json?.error?.message ?? `请求失败 (${response.status})`);
      }
      entries.set(path, {
        status: "success",
        data: json.data,
        updatedAt: Date.now(),
        ttl,
      });
      emit();
      return json.data as T;
    })
    .catch((error: unknown) => {
      const previous = entries.get(path);
      if (!previous || previous.status !== "success") {
        entries.set(path, {
          status: "error",
          error: error instanceof Error ? error.message : String(error),
          updatedAt: Date.now(),
          ttl,
        });
        emit();
      }
      throw error;
    })
    .finally(() => {
      inflight.delete(path);
    });

  inflight.set(path, promise);
  return promise;
}

/** Warm the cache without blocking or surfacing errors. */
export function prefetchCatalog(path: string): void {
  if (typeof window === "undefined") return;
  if (entries.get(path)?.status === "success" || inflight.has(path)) return;
  void loadCatalog(path).catch(() => {});
}

export function peekCatalog<T>(path: string): T | undefined {
  const entry = entries.get(path);
  return entry?.status === "success" ? (entry.data as T) : undefined;
}

export function useCatalog<T>(path: string | null): {
  data: T | undefined;
  loading: boolean;
  error: string | null;
} {
  const entry = useSyncExternalStore(
    subscribeCatalog,
    () => snapshotFor(path),
    () => undefined,
  );

  useEffect(() => {
    if (!path) return;
    void loadCatalog(path).catch(() => {});
  }, [path]);

  return {
    data: entry?.status === "success" ? (entry.data as T) : undefined,
    loading: Boolean(path) && (!entry || entry.status === "loading"),
    error: entry?.status === "error" ? (entry.error ?? "加载失败") : null,
  };
}
