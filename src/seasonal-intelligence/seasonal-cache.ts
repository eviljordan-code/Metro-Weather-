interface CacheRecord<T> {
  value: T;
  expiresAt: number;
}

/**
 * Small bounded TTL cache safe for both browser and Node serverless runtimes.
 */
export class SeasonalTtlCache<T> {
  private store = new Map<string, CacheRecord<T>>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(ttlMs = 30 * 60 * 1000, maxEntries = 100) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
  }

  static coordKey(lat: number, lng: number, suffix = ''): string {
    const base = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    return suffix ? `${base}:${suffix}` : base;
  }

  get(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    // Refresh recency
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, customTtlMs?: number): void {
    const ttl = customTtlMs ?? this.ttlMs;
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttl,
    });
  }

  clear(): void {
    this.store.clear();
  }
}
