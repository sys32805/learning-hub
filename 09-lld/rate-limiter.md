# LLD: rate limiter (in code)

**Home:** [LLD](09-lld/README.md) | **System design view:** [Distributed rate limiter](08-system-design/case-rate-limiter.md)

## Requirements
- `boolean allow(String clientId)` decides if a request passes.
- Different algorithms must be swappable.
- Thread-safe, low overhead per call.

## Design
- `RateLimiter` interface (Strategy).
- Implementations: `TokenBucketLimiter`, `FixedWindowLimiter`, `SlidingWindowLogLimiter`.
- A `Map<String, State>` keeps one state per client.
- `Clock` injected for tests.

```java
public interface RateLimiter {
    boolean allow(String clientId);
}
```

## Token bucket
Bucket holds up to `capacity` tokens. Tokens refill at `refillPerSecond`. Each request takes one token. Allows bursts up to capacity, then a steady rate.
```java
public class TokenBucketLimiter implements RateLimiter {

    private static final class Bucket {
        double tokens;
        long lastRefillNanos;
        Bucket(double tokens, long now) { this.tokens = tokens; this.lastRefillNanos = now; }
    }

    private final double capacity;
    private final double refillPerNano;
    private final LongSupplier nanoClock;
    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();

    public TokenBucketLimiter(int capacity, double refillPerSecond, LongSupplier nanoClock) {
        this.capacity = capacity;
        this.refillPerNano = refillPerSecond / 1_000_000_000.0;
        this.nanoClock = nanoClock;
    }

    @Override
    public boolean allow(String clientId) {
        long now = nanoClock.getAsLong();
        Bucket b = buckets.computeIfAbsent(clientId, k -> new Bucket(capacity, now));
        synchronized (b) {                                  // lock per client, not global
            double refill = (now - b.lastRefillNanos) * refillPerNano;
            b.tokens = Math.min(capacity, b.tokens + refill);
            b.lastRefillNanos = now;
            if (b.tokens >= 1) {
                b.tokens -= 1;
                return true;
            }
            return false;
        }
    }
}
```
Use: `new TokenBucketLimiter(10, 5, System::nanoTime)` allows bursts of 10 and 5 requests per second sustained.

## Fixed window counter
```java
public class FixedWindowLimiter implements RateLimiter {
    private record Window(long id, AtomicInteger count) {}
    private final int limit;
    private final long windowMillis;
    private final LongSupplier clock;
    private final ConcurrentHashMap<String, Window> windows = new ConcurrentHashMap<>();

    public FixedWindowLimiter(int limit, long windowMillis, LongSupplier clock) {
        this.limit = limit; this.windowMillis = windowMillis; this.clock = clock;
    }

    @Override
    public boolean allow(String clientId) {
        long id = clock.getAsLong() / windowMillis;
        Window w = windows.compute(clientId, (k, old) ->
            (old == null || old.id() != id) ? new Window(id, new AtomicInteger()) : old);
        return w.count().incrementAndGet() <= limit;
    }
}
```
Weakness: a client can send `limit` at the end of one window and `limit` at the start of the next, so 2x in a short span.

## Comparison
| Algorithm | Memory per client | Burst | Accuracy | Note |
|-----------|-------------------|-------|----------|------|
| Fixed window | 1 counter | 2x at edges | Low | Simplest |
| Sliding window log | N timestamps | None | Exact | Memory heavy |
| Sliding window counter | 2 counters | Smooth | Approximate | Good default |
| Token bucket | 2 numbers | Controlled | Good | Used by many APIs |
| Leaky bucket | queue | Smoothed output | Good | Shapes traffic |

## Follow-ups
- Memory cleanup: evict idle clients (scheduled task, or Caffeine with `expireAfterAccess`).
- Per-endpoint or per-plan rules: `RateLimitRule` objects selected by a resolver.
- Distributed: move state to Redis and run the check in a Lua script so read-modify-write is atomic.
- Response: HTTP 429 with `Retry-After`.
