import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export type RateLimitScope = 'auth' | 'attempt' | 'complete' | 'hint' | 'merge' | 'profile';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  backend: 'upstash' | 'memory';
}

interface ScopeConfig {
  maxRequests: number;
  windowSeconds: number;
}

const SCOPE_LIMITS: Record<RateLimitScope, ScopeConfig> = {
  auth: { maxRequests: 10, windowSeconds: 60 },
  attempt: { maxRequests: 60, windowSeconds: 60 },
  complete: { maxRequests: 30, windowSeconds: 60 },
  hint: { maxRequests: 30, windowSeconds: 60 },
  merge: { maxRequests: 10, windowSeconds: 60 },
  profile: { maxRequests: 30, windowSeconds: 60 },
};

// In-memory sliding-window store used automatically in local dev / CI when Upstash env vars are unset.
const memoryBuckets = new Map<string, number[]>();

let upstashRedis: Redis | null = null;
const upstashLimiters = new Map<RateLimitScope, Ratelimit>();

function getUpstashLimiter(scope: RateLimitScope): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  if (!upstashRedis) {
    upstashRedis = new Redis({ url, token });
  }

  let limiter = upstashLimiters.get(scope);
  if (!limiter) {
    const cfg = SCOPE_LIMITS[scope];
    limiter = new Ratelimit({
      redis: upstashRedis,
      limiter: Ratelimit.slidingWindow(cfg.maxRequests, `${cfg.windowSeconds} s`),
      prefix: `codekub:rl:${scope}`,
    });
    upstashLimiters.set(scope, limiter);
  }

  return limiter;
}

export function resetMemoryRateLimiter(): void {
  memoryBuckets.clear();
}

export async function checkRateLimit(
  scope: RateLimitScope,
  identifier: string,
  nowMs: number = Date.now(),
): Promise<RateLimitResult> {
  const cfg = SCOPE_LIMITS[scope];
  const upstash = getUpstashLimiter(scope);

  if (upstash) {
    try {
      const res = await upstash.limit(identifier);
      return {
        allowed: res.success,
        limit: res.limit,
        remaining: res.remaining,
        resetAt: res.reset,
        backend: 'upstash',
      };
    } catch {
      // Graceful degradation (NX-11): fall through to in-memory limiter if Redis is temporarily unreachable
    }
  }

  const key = `${scope}:${identifier}`;
  const windowMs = cfg.windowSeconds * 1000;
  const cutoff = nowMs - windowMs;
  const existing = (memoryBuckets.get(key) ?? []).filter((ts) => ts > cutoff);

  if (existing.length >= cfg.maxRequests) {
    const oldest = existing[0] ?? nowMs;
    memoryBuckets.set(key, existing);
    return {
      allowed: false,
      limit: cfg.maxRequests,
      remaining: 0,
      resetAt: oldest + windowMs,
      backend: 'memory',
    };
  }

  existing.push(nowMs);
  memoryBuckets.set(key, existing);

  return {
    allowed: true,
    limit: cfg.maxRequests,
    remaining: Math.max(0, cfg.maxRequests - existing.length),
    resetAt: nowMs + windowMs,
    backend: 'memory',
  };
}

export function getClientIdentifier(request: Request, fallbackUserId?: string): string {
  if (fallbackUserId) return `u:${fallbackUserId}`;
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) return `ip:${firstIp}`;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return `ip:${realIp}`;
  return 'ip:local';
}
