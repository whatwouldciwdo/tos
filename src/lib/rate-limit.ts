// In-memory token bucket rate limiter; single-server only (use Redis for multi-server).

interface RateLimitEntry {
  tokens: number;
  lastRefill: number;
}

interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

class RateLimiter {
  private store: Map<string, RateLimitEntry>;
  private cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.store = new Map();
    
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
  }

  check(key: string, config: RateLimitConfig): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now();
    let entry = this.store.get(key);

    if (!entry) {
      entry = {
        tokens: config.maxRequests - 1,
        lastRefill: now,
      };
      this.store.set(key, entry);
      
      return {
        allowed: true,
        remaining: entry.tokens,
        resetAt: now + config.windowMs,
      };
    }

    const timePassed = now - entry.lastRefill;
    const tokensToAdd = Math.floor(timePassed / config.windowMs) * config.maxRequests;

    if (tokensToAdd > 0) {
      entry.tokens = Math.min(config.maxRequests, entry.tokens + tokensToAdd);
      entry.lastRefill = now;
    }

    if (entry.tokens > 0) {
      entry.tokens--;
      this.store.set(key, entry);
      
      return {
        allowed: true,
        remaining: entry.tokens,
        resetAt: entry.lastRefill + config.windowMs,
      };
    }

    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.lastRefill + config.windowMs,
    };
  }

  private cleanup(): void {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;

    for (const [key, entry] of this.store.entries()) {
      if (entry.lastRefill < oneHourAgo) {
        this.store.delete(key);
      }
    }
  }

  reset(): void {
    this.store.clear();
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}

export const rateLimiter = new RateLimiter();

export const RATE_LIMIT_CONFIGS = {
  general: {
    maxRequests: 100,
    windowMs: 15 * 60 * 1000,
  },
  
  // Keyed by IP.
  login: {
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  },
  
  // Keyed by user.
  createTor: {
    maxRequests: 10,
    windowMs: 15 * 60 * 1000,
  },
  
  // Keyed by user.
  updateTor: {
    maxRequests: 50,
    windowMs: 15 * 60 * 1000,
  },
};

// Edge Runtime lacks process-exit hooks; the class cleanup interval handles memory.
