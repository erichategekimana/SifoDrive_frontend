/**
 * Lightweight OOP in-memory TTL + in-flight request deduplication cache
 * with synchronous peek(), stale-while-revalidate support, and generation-safe
 * invalidation so stale in-flight GETs never overwrite freshly invalidated data.
 */
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  staleUntil: number;
}

export class ResponseCache {
  private static instance: ResponseCache;
  private cache = new Map<string, CacheEntry<unknown>>();
  private inFlight = new Map<string, Promise<unknown>>();
  private generation = 0;

  private constructor() {}

  public static getInstance(): ResponseCache {
    if (!ResponseCache.instance) {
      ResponseCache.instance = new ResponseCache();
    }
    return ResponseCache.instance;
  }

  /**
   * Synchronously read a warm (or optionally stale) value so views can
   * initialize state without flashing a loading spinner on tab switches.
   */
  public peek<T>(key: string, allowStale = false): T | undefined {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return undefined;
    const now = Date.now();
    if (entry.expiresAt > now) return entry.value;
    if (allowStale && entry.staleUntil > now) return entry.value;
    return undefined;
  }

  public async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs = 30_000
  ): Promise<T> {
    const now = Date.now();
    const cached = this.cache.get(key) as CacheEntry<T> | undefined;
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }

    const pending = this.inFlight.get(key) as Promise<T> | undefined;
    if (pending) {
      return pending;
    }

    const startGen = this.generation;
    const promise = fetcher()
      .then((value) => {
        // Only populate cache if no invalidation/clear happened while in-flight
        if (this.generation === startGen) {
          const settledAt = Date.now();
          this.cache.set(key, {
            value,
            expiresAt: settledAt + ttlMs,
            staleUntil: settledAt + ttlMs * 4,
          });
        }
        return value;
      })
      .finally(() => {
        if (this.inFlight.get(key) === promise) {
          this.inFlight.delete(key);
        }
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  public invalidate(prefix: string): void {
    this.generation += 1;
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
      }
    }
    for (const key of this.inFlight.keys()) {
      if (key.startsWith(prefix)) {
        this.inFlight.delete(key);
      }
    }
  }

  public clear(): void {
    this.generation += 1;
    this.cache.clear();
    this.inFlight.clear();
  }
}
