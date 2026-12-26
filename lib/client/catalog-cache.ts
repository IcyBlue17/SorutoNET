"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { CatalogInitial } from "@/lib/query";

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
    .catch(() => {
      throw new Error("网络连接失败，请检查网络后重试");
    })
    .then(async (response) => {
      const json = (await response.json().catch(() => null)) as {
        ok?: boolean;
        data?: unknown;
        error?: { message?: string };
      } | null;
      if (!json) {
        throw new Error(`请求失败（HTTP ${response.status}）`);
      }
      if (!response.ok || !json.ok) {
        throw new Error(json.error?.message ?? `请求失败（HTTP ${response.status}）`);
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

export function seedCatalog<T>(path: string, data: T): void {
  if (entries.get(path)?.status === "success") return;
  entries.set(path, {
    status: "success",
    data,
    updatedAt: Date.now(),
    ttl: DEFAULT_TTL,
  });
  emit();
}

export function useCatalog<T>(
  path: string | null,
  initial?: CatalogInitial<T>,
): {
  data: T | undefined;
  loading: boolean;
  error: string | null;
  retry: () => void;
} {
  const entry = useSyncExternalStore(
    subscribeCatalog,
    () => snapshotFor(path),
    () => undefined,
  );

  useEffect(() => {
    if (!path) return;
    if (initial && initial.path === path) {
      if (entries.get(path)?.status !== "success") {
        seedCatalog(path, initial.data);
      }
      return;
    }
    void loadCatalog(path).catch(() => {});
  }, [path, initial]);

  const initialData = initial && initial.path === path ? initial.data : undefined;
  const data = entry?.status === "success" ? (entry.data as T) : initialData;

  return {
    data,
    loading: Boolean(path) && data === undefined && (!entry || entry.status === "loading"),
    error: entry?.status === "error" ? (entry.error ?? "加载失败") : null,
    retry: () => {
      if (path) void loadCatalog(path, { force: true }).catch(() => {});
    },
  };
}
