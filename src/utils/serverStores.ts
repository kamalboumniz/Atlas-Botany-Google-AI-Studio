/**
 * Swappable server-side store abstractions for rate limiting, idempotency,
 * and binary response caching (e.g., synthesized audio).
 *
 * Default implementations are bounded in-memory stores with TTL pruning and
 * LRU eviction — ideal for single-instance dev/preview environments.
 * For multi-instance production deployments, implement the same interfaces
 * against Redis (see Redis*StoreStub classes below) and wire them in via
 * `process.env.REDIS_URL`.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtMs: number;
}

export interface RateLimitStore {
  check(bucket: string, key: string, maxRequests: number, windowMs: number): RateLimitResult;
}

export interface IdempotencyStore {
  get(key: string): Record<string, unknown> | null;
  set(key: string, value: Record<string, unknown>, ttlMs?: number): void;
}

export interface ByteCacheEntry {
  data: Buffer;
  contentType: string;
  ts: number;
}

export interface ByteCacheStore {
  get(key: string): ByteCacheEntry | null;
  set(key: string, entry: Omit<ByteCacheEntry, 'ts'>): void;
  readonly byteSize: number;
  readonly size: number;
}

export class MemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, number[]>();
  private readonly maxBuckets: number;
  private lastPruneAt = Date.now();

  constructor(maxBuckets = 5000) {
    this.maxBuckets = maxBuckets;
  }

  private prune(now: number, maxWindowMs: number): void {
    for (const [id, timestamps] of this.buckets) {
      const alive = timestamps.filter((ts) => now - ts < maxWindowMs);
      if (alive.length === 0) {
        this.buckets.delete(id);
      } else if (alive.length !== timestamps.length) {
        this.buckets.set(id, alive);
      }
    }
    this.lastPruneAt = now;
  }

  check(bucket: string, key: string, maxRequests: number, windowMs: number): RateLimitResult {
    const now = Date.now();
    if (now - this.lastPruneAt > 60_000 || this.buckets.size > this.maxBuckets) {
      this.prune(now, Math.max(windowMs, 60_000));
    }

    const id = `${bucket}:${key}`;
    const recent = (this.buckets.get(id) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? now;
      this.buckets.set(id, recent);
      return {
        allowed: false,
        remaining: 0,
        resetAtMs: oldest + windowMs,
      };
    }

    recent.push(now);
    // Refresh insertion order for rough LRU eviction if still capped
    this.buckets.delete(id);
    this.buckets.set(id, recent);

    while (this.buckets.size > this.maxBuckets) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey === undefined) break;
      this.buckets.delete(oldestKey);
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      resetAtMs: (recent[0] ?? now) + windowMs,
    };
  }
}

export class MemoryIdempotencyStore implements IdempotencyStore {
  private readonly cache = new Map<string, { ts: number; ttlMs: number; value: Record<string, unknown> }>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number;

  constructor(maxEntries = 1000, defaultTtlMs = 15 * 60_000) {
    this.maxEntries = maxEntries;
    this.defaultTtlMs = defaultTtlMs;
  }

  get(key: string): Record<string, unknown> | null {
    const hit = this.cache.get(key);
    if (!hit) return null;
    if (Date.now() - hit.ts > hit.ttlMs) {
      this.cache.delete(key);
      return null;
    }
    return hit.value;
  }

  set(key: string, value: Record<string, unknown>, ttlMs = this.defaultTtlMs): void {
    const now = Date.now();
    // Prune expired entries first when approaching cap
    if (this.cache.size >= this.maxEntries) {
      for (const [k, entry] of this.cache) {
        if (now - entry.ts > entry.ttlMs) this.cache.delete(k);
      }
    }
    if (this.cache.has(key)) this.cache.delete(key);
    this.cache.set(key, { ts: now, ttlMs, value });
    while (this.cache.size > this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) break;
      this.cache.delete(oldest);
    }
  }
}

export class MemoryByteLruCache implements ByteCacheStore {
  private readonly cache = new Map<string, ByteCacheEntry>();
  private readonly maxEntries: number;
  private readonly maxBytes: number;
  private readonly ttlMs: number;
  private currentBytes = 0;

  constructor(options: { maxEntries?: number; maxBytes?: number; ttlMs?: number } = {}) {
    this.maxEntries = options.maxEntries ?? 60;
    this.maxBytes = options.maxBytes ?? 32 * 1024 * 1024; // 32 MB default cap
    this.ttlMs = options.ttlMs ?? 6 * 60 * 60_000;
  }

  get byteSize(): number {
    return this.currentBytes;
  }

  get size(): number {
    return this.cache.size;
  }

  private deleteKey(key: string): void {
    const existing = this.cache.get(key);
    if (!existing) return;
    this.currentBytes -= existing.data.byteLength;
    this.cache.delete(key);
  }

  get(key: string): ByteCacheEntry | null {
    const hit = this.cache.get(key);
    if (!hit) return null;
    if (Date.now() - hit.ts > this.ttlMs) {
      this.deleteKey(key);
      return null;
    }
    // Promote to most-recently-used
    this.cache.delete(key);
    this.cache.set(key, hit);
    return hit;
  }

  set(key: string, entry: Omit<ByteCacheEntry, 'ts'>): void {
    const byteLen = entry.data.byteLength;
    if (byteLen > this.maxBytes) return; // Skip items larger than total cache budget

    const now = Date.now();
    for (const [k, existing] of this.cache) {
      if (now - existing.ts > this.ttlMs) this.deleteKey(k);
    }

    if (this.cache.has(key)) this.deleteKey(key);

    while (
      this.cache.size > 0 &&
      (this.cache.size >= this.maxEntries || this.currentBytes + byteLen > this.maxBytes)
    ) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) break;
      this.deleteKey(oldest);
    }

    this.cache.set(key, { ...entry, ts: now });
    this.currentBytes += byteLen;
  }
}

/**
 * Production adapter stub for Redis-backed rate limiting.
 * Replace with an ioredis / node-redis implementation using a Lua sliding-window
 * script when deploying multiple Node instances.
 */
export class RedisRateLimitStoreStub implements RateLimitStore {
  private readonly redisUrl: string;
  constructor(redisUrl: string) {
    this.redisUrl = redisUrl;
    void this.redisUrl;
  }
  check(_bucket: string, _key: string, _maxRequests: number, _windowMs: number): RateLimitResult {
    throw new Error('RedisRateLimitStoreStub is not wired yet. Install ioredis and implement check() using REDIS_URL.');
  }
}

/**
 * Production adapter stub for Redis-backed idempotency storage.
 */
export class RedisIdempotencyStoreStub implements IdempotencyStore {
  private readonly redisUrl: string;
  constructor(redisUrl: string) {
    this.redisUrl = redisUrl;
    void this.redisUrl;
  }
  get(_key: string): Record<string, unknown> | null {
    throw new Error('RedisIdempotencyStoreStub is not wired yet. Install ioredis and implement get()/set().');
  }
  set(_key: string, _value: Record<string, unknown>, _ttlMs?: number): void {
    throw new Error('RedisIdempotencyStoreStub is not wired yet. Install ioredis and implement get()/set().');
  }
}
