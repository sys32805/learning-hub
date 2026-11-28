# Case study: distributed rate limiter

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Reliability and security](08-system-design/reliability-and-security.md) · [Caching](08-system-design/caching.md) · [Load balancing](08-system-design/load-balancing-and-networking.md)

---

## 1. Requirements

**Functional**
- Limit requests per client (user ID, API key, IP) per endpoint, for example 100 requests per minute.
- Support different rules per route, per plan (free, paid) and for burst allowance.
- Return a clear rejection (`429`) with retry information.

**Non-functional**
- Very low added latency (target under 2 to 5 ms per check).
- Works across many gateway or application instances (shared state).
- Highly available. A limiter failure must not take the whole API down.
- Reasonably accurate. Small over-admission under races is acceptable for most uses.
- Rules changeable without redeploying.

**Clarifying questions to ask:** client-side, server-side or gateway? Hard or soft limit? Per user, per IP, per API key? How many clients? Is exactness required (billing) or protection (best effort)?

## 2. Estimation

```text
Gateway traffic: 100,000 rps peak
Active clients in a window: 10 M
State per client per rule: ~64 bytes (key + counter/timestamps)
Memory: 10 M * 64 B ≈ 640 MB per rule → fits in one Redis node; shard for throughput
Redis ops: 100,000 checks/s, one atomic script each → needs a small cluster (a node does ~100k ops/s simple commands)
```

## 3. Where to place it

- **Client-side:** easy to bypass. Not a defence.
- **In the API gateway or edge proxy:** best default. Rejects early, before backend work. Examples: Spring Cloud Gateway `RequestRateLimiter`, Nginx `limit_req`, Envoy, Kong.
- **Inside each service:** finer rules per business operation (for example per tenant per expensive endpoint). Use a shared library or filter.
- Often both: coarse at the edge, fine in services.

## 4. Algorithms

| Algorithm | State | Accuracy | Burst | Notes |
|-----------|-------|----------|-------|-------|
| Fixed window | 1 counter | Edge bursts up to 2x | Yes, at boundary | Simplest |
| Sliding window log | Sorted set of timestamps | Exact | No | Memory heavy for high limits |
| Sliding window counter | 2 counters | Close | Smoothed | Great memory/accuracy balance |
| Token bucket | tokens + last refill time | Good | Controlled by capacity | Most popular |
| Leaky bucket | Queue + drain rate | Smooth rate | No (queue absorbs) | Output shaping |

I would pick **token bucket** for general APIs (bursts are normal for humans and clients) and **sliding window counter** when a strict "N per minute" is a product requirement.

### Sliding window counter formula
```text
rate = prev_window_count * ((window - elapsed_in_current) / window) + current_window_count
allow if rate < limit
```

## 5. Atomicity: Redis plus Lua

A naive "GET, check, INCR" has a race: two requests read the same value and both pass. Run the logic atomically in Redis with a Lua script (Redis executes it as one unit).

```text
-- KEYS[1] = bucket key; ARGV = capacity, refill_per_sec, now_ms, cost
local data = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens = tonumber(data[1]) or tonumber(ARGV[1])
local ts = tonumber(data[2]) or tonumber(ARGV[3])
local elapsed = math.max(0, tonumber(ARGV[3]) - ts) / 1000
tokens = math.min(tonumber(ARGV[1]), tokens + elapsed * tonumber(ARGV[2]))
local allowed = 0
if tokens >= tonumber(ARGV[4]) then tokens = tokens - tonumber(ARGV[4]); allowed = 1 end
redis.call('HMSET', KEYS[1], 'tokens', tokens, 'ts', ARGV[3])
redis.call('PEXPIRE', KEYS[1], math.ceil(tonumber(ARGV[1]) / tonumber(ARGV[2]) * 1000) * 2)
return { allowed, math.floor(tokens) }
```

Use Redis server time (`TIME`) inside the script, or pass a time from one trusted source, to avoid clock skew between app nodes.

## 6. API and response

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1735689600
Content-Type: application/problem+json
```

Allowed responses also carry `X-RateLimit-Remaining` so well-behaved clients can self-throttle.

## 7. High-level design

```text
 Client --> [ API Gateway / Rate-limit filter ] --> Backend services
                    |            ^
         rule lookup|            | counters (atomic Lua)
                    v            |
            +-------------+   +------------------+
            | Rules cache |   | Redis cluster    |
            | (local, TTL)|   | (sharded by key) |
            +------+------+   +------------------+
                   ^
          +--------+--------+
          | Rules store /   |  <-- admin API, config service
          | config service  |
          +-----------------+
```

Flow: build the key (`rl:{rule}:{clientId}`), fetch the rule from a local cache (refreshed from the config service), call the Lua script, and either forward or reject. Keys are sharded across Redis nodes by hash of the key, so one client's state lives on one node.

## 8. Spring Boot sketch

```java
@Component
public class RateLimitFilter extends OncePerRequestFilter {
    private final RedisTemplate<String, String> redis;
    private final RedisScript<List<Long>> script;
    private final RuleResolver rules;

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        Rule rule = rules.resolve(req);
        String key = "rl:" + rule.name() + ":" + clientId(req);
        List<Long> r;
        try {
            r = redis.execute(script, List.of(key),
                    String.valueOf(rule.capacity()), String.valueOf(rule.refillPerSec()),
                    String.valueOf(System.currentTimeMillis()), "1");
        } catch (Exception e) {
            chain.doFilter(req, res);                // fail open on limiter outage (policy choice)
            return;
        }
        if (r != null && r.get(0) == 0L) {
            res.setStatus(429);
            res.setHeader("Retry-After", "1");
            return;
        }
        chain.doFilter(req, res);
    }
}
```

## 9. Deep dive: scaling and consistency

- **Single Redis hot key:** one very active client (or a bot on one IP) concentrates load on one shard. Acceptable, since a client's cost is bounded by its own limit, and the limit also protects Redis.
- **Latency:** every request makes a network call to Redis (about 0.5 ms). Reduce with local approximate counting: each node takes a quota slice (for example 10% of the limit) and syncs with Redis periodically. Trades accuracy for fewer calls. Allows brief over-admission.
- **Multi-region:** per-region limits (limit divided by regions) avoid cross-region calls. For a global limit, accept eventual sync with asynchronous replication, and keep limits conservative.
- **Redis failover:** the async replica may miss the last counters, so clients might get a few extra requests. Fine for protection.
- **Race and over-admission:** with Lua there is no race inside Redis. With local slices there is bounded over-admission.
- **Fail-open vs fail-closed:** fail open for ordinary APIs to protect availability, but fail closed (or use a strict local fallback) for sensitive endpoints such as login and OTP.
- **Dynamic rules:** stored in a config service, cached locally with a short TTL or pushed via pub/sub. Different limits by tier, endpoint and cost (a heavy search costs 5 tokens).

## 10. Other limiter types worth naming

- **Concurrency limiter:** cap in-flight requests per client or per service (a semaphore or Resilience4j Bulkhead). Protects the backend directly.
- **Adaptive load shedding:** drop low-priority traffic when CPU or queue length passes a threshold.
- **Quota (monthly):** billing-grade counter, stored durably, eventually consistent increments, reconciled.
- **Tarpit and CAPTCHA** for credential stuffing.

## 11. Trade-offs

| Choice | Gain | Cost |
|--------|------|------|
| Central Redis | Accurate global view | Extra network hop, dependency |
| Local counters | No hop, very fast | Inaccurate across nodes |
| Token bucket | Bursts, simple | Two tunables |
| Sliding log | Exactness | Memory |
| Fail-open | Availability | Protection lost during outage |

## 12. Follow-up questions

- How do you rate limit by IP when users sit behind a NAT or a CDN? (Use `X-Forwarded-For` only from trusted proxies, limit by user or API key after authentication, and keep IP limits high.)
- How would you test it? (Unit tests with a fake clock, concurrency tests of the script, load tests, and checking boundary behaviour.)
- How do you give a paid tier higher limits? (Rule lookup by plan from the token claims.)

---

## Interview Q&A

**Q1. Why is a Lua script needed in Redis?**  
Read-check-write across several commands is not atomic, so concurrent requests can both pass. A Lua script runs as one atomic unit, and also saves round trips.

**Q2. Token bucket vs sliding window counter?**  
Token bucket permits controlled bursts and is easy to reason about, with state of tokens and last refill time. Sliding window counter approximates an exact rolling window with two counters, good for strict per-minute quotas.

**Q3. How do you avoid adding latency on every request?**  
Keep Redis close (same AZ), use pipelining or a single script call, cache rules locally, and for extreme scale use local quota slices that sync periodically.

**Q4. What if Redis is unreachable?**  
Choose per endpoint: fail open with a coarse in-memory fallback limit for general APIs, fail closed for sensitive operations. Alert, and keep Redis highly available with replicas and automatic failover.

**Q5. How do you rate limit across multiple regions?**  
Allocate each region a share of the global limit, or sync counters asynchronously and accept small over-admission. Strict global limits need cross-region coordination and add latency, so avoid them unless required.

**Q6. Which identifier do you limit on?**  
API key or user ID after authentication, IP address for anonymous endpoints (with care about NAT), and sometimes a composite such as user plus endpoint. Use multiple layers.

**Q7. What do you return when the limit is exceeded?**  
`429 Too Many Requests` with `Retry-After` and rate limit headers, and a problem JSON body. Ask clients to retry with exponential backoff and jitter.

**Q8. How do you handle bursts from legitimate clients?**  
Token bucket capacity above the steady rate, so short spikes pass, while sustained overuse is blocked.

**Q9. Where would you implement it in a Spring Cloud Gateway setup?**  
Use the built-in `RequestRateLimiter` filter with a Redis-based `RedisRateLimiter` (token bucket, `replenishRate` and `burstCapacity`) and a `KeyResolver` bean that returns the client key.

**Q10. How does a rate limiter differ from a circuit breaker?**  
A rate limiter protects a service from too many incoming calls from a client. A circuit breaker protects a client from a failing downstream by stopping calls to it. Both limit load but at opposite ends.

---

## Say this in 60 seconds

"I put the limiter at the gateway, with finer rules in services. I use a token bucket for burst-friendly limits and a sliding window counter for strict quotas. State lives in a sharded Redis, updated by an atomic Lua script so concurrent requests cannot both pass. Rules are cached locally and pushed from a config service. I return 429 with Retry-After. If Redis fails I fail open for normal APIs and closed for login and payments, and I can cut Redis calls with local quota slices at the cost of slight over-admission."

**Next:** [Case: notification system](08-system-design/case-notification-system.md)
