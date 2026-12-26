export const DERIVED_TTL_MS = 60 * 60 * 1000;

interface MemoEntry<T> {
  expiresAt: number;
  promise: Promise<T>;
}

const globalMemo = globalThis as unknown as {
  __sorutoDerivedMemo?: Map<string, MemoEntry<unknown>>;
};
const memoStore = globalMemo.__sorutoDerivedMemo ?? (globalMemo.__sorutoDerivedMemo = new Map());

/** In-memory async memo with in-flight de-duplication and a short TTL. */
export function memo<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = memoStore.get(key);
  if (hit && hit.expiresAt > now) return hit.promise as Promise<T>;

  for (const [k, entry] of memoStore) {
    if (entry.expiresAt <= now) memoStore.delete(k);
  }

  const promise = loader().catch((error) => {
    const current = memoStore.get(key);
    if (current && current.promise === promise) memoStore.delete(key);
    throw error;
  });
  memoStore.set(key, { expiresAt: now + ttlMs, promise: promise as Promise<unknown> });
  while (memoStore.size > 64) {
    const oldest = memoStore.keys().next().value;
    if (oldest === undefined) break;
    memoStore.delete(oldest);
  }
  return promise;
}

/** Shortens the lifetime of an entry, e.g. when it was built from partial upstream data. */
export function expireMemoWithin(key: string, ttlMs: number): void {
  const entry = memoStore.get(key);
  if (entry) entry.expiresAt = Math.min(entry.expiresAt, Date.now() + ttlMs);
}
