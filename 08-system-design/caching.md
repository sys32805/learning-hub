# Caching

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Databases and scaling](08-system-design/databases-and-scaling.md) · [Load balancing](08-system-design/load-balancing-and-networking.md) · [Spring annotations](05-spring-boot/interview/annotations.md)

---

## 1. Why and where to cache

A cache trades memory and freshness for speed and database load. Layers, from the user inward:

1. Browser cache (`Cache-Control`, `ETag`)
2. CDN / edge cache
3. API gateway or reverse proxy cache
4. Application local cache (Caffeine, Guava)
5. Distributed cache (Redis, Memcached)
6. Database buffer pool and query cache

Cache what is read often, expensive to compute, and tolerant of slight staleness. Do not cache data that must be strongly consistent (account balance used for a debit check) unless you control invalidation precisely.

## 2. Caching strategies (write and read patterns)

### Cache-aside (lazy loading)
Application checks the cache. On a miss it reads the DB, then fills the cache. Writes go to the DB and then delete (or update) the cache entry. Most common. The cache holds only what is requested, and a cache failure does not stop the service, though latency rises.

```java
public Product get(long id) {
    String key = "product:" + id;
    Product p = redis.get(key);
    if (p != null) return p;
    p = repo.findById(id).orElseThrow();
    redis.set(key, p, Duration.ofMinutes(10));
    return p;
}
public void update(Product p) {
    repo.save(p);
    redis.delete("product:" + p.getId());   // delete, do not update
}
```

Delete rather than update on write: updating can race with a concurrent reader and leave stale data longer.

### Read-through
The cache itself loads from the DB on a miss (through a loader). Application code only talks to the cache. Cleaner code, but needs a cache layer that supports loaders (Caffeine `LoadingCache`, Hazelcast).

### Write-through
Writes go to the cache, and the cache synchronously writes to the DB. Cache and DB stay consistent, writes are slower. Good with read-through.

### Write-back (write-behind)
Writes go to the cache, which flushes to the DB asynchronously in batches. Very fast writes, but data is lost if the cache node dies before flushing. Use for counters, view counts, analytics where small loss is acceptable.

### Write-around
Writes go straight to the DB and skip the cache. Reads fill the cache. Avoids polluting the cache with data that is written once and rarely read.

| Strategy | Read latency | Write latency | Consistency | Risk |
|----------|--------------|---------------|-------------|------|
| Cache-aside | Miss = slow | Fast | Eventual (TTL, delete) | Stale reads on race |
| Read-through | Miss = slow | n/a | Same as aside | Loader dependency |
| Write-through | Fast | Slower | Strong between cache and DB | Write amplification |
| Write-back | Fast | Fastest | Weak | Data loss |
| Write-around | Miss after write | Fast | Eventual | Cold reads after write |

## 3. Eviction policies

- **LRU** (least recently used): evict what has not been touched longest. Good default. Java: `LinkedHashMap` with `accessOrder=true` and `removeEldestEntry`.
- **LFU** (least frequently used): evict the least accessed. Better for stable popularity, slow to forget old hot items. Caffeine uses TinyLFU admission.
- **FIFO**, **random**, **TTL-based** expiry.
- Redis `maxmemory-policy`: `allkeys-lru`, `volatile-lru`, `allkeys-lfu`, `volatile-ttl`, `noeviction`. A cache should normally use `allkeys-lru` or `allkeys-lfu`. `noeviction` makes writes fail when memory is full.

## 4. Invalidation

"There are only two hard things in computer science: cache invalidation and naming things."

Options:

- **TTL:** simplest, bounded staleness. Add random jitter so keys do not expire together.
- **Explicit delete on write:** accurate but you must find every key affected (list pages, aggregates).
- **Event-driven:** publish change events (Kafka, CDC with Debezium) and have consumers evict or refresh. Decouples writers from cache keys.
- **Versioned keys:** `product:42:v7`. Increment the version on change. Old entries expire naturally.

## 5. Classic failure modes

### Cache stampede (thundering herd)
A hot key expires and thousands of requests miss at once, all hitting the DB.

Fixes:
- **Single-flight / request coalescing:** one thread loads, the others wait. Caffeine does this for you with `LoadingCache`.
- **Distributed lock** around the load (`SET key lock NX PX 5000`).
- **Early refresh / soft TTL:** refresh in the background before the real expiry.
- **TTL jitter:** randomise expiry.
- Serve stale while revalidating.

### Cache penetration
Requests for keys that never exist (attack or bug) bypass the cache every time.

Fixes: cache the negative result with a short TTL, use a **Bloom filter** in front to reject keys that definitely do not exist, validate input.

### Cache avalanche
Many keys expire at once, or the cache cluster fails, and the DB is crushed.

Fixes: TTL jitter, multi-node Redis with replicas and failover, circuit breakers and load shedding toward the DB, warm the cache before cutover.

### Hot key
One key gets a disproportionate share of traffic (a celebrity profile, a flash-sale product). One Redis shard saturates.

Fixes: replicate the hot key across shards with suffixes (`key#1..#N`, random pick on read), add an in-process local cache with a short TTL in front, detect hot keys and promote them.

### Stale data and race conditions
Reader loads old DB value, writer updates DB and deletes the key, reader then writes the old value into the cache. Mitigate with short TTLs, versioning, or delayed double delete. For strict needs, do not cache or use write-through with a single writer per key.

## 6. Local vs distributed cache

| | Local (Caffeine) | Distributed (Redis) |
|---|------------------|---------------------|
| Latency | Nanoseconds | ~0.5-1 ms network |
| Consistency across nodes | Each node differs | One shared view |
| Capacity | JVM heap | Cluster memory |
| Failure impact | Lost on restart | Survives app restarts |

A common two-level design: Caffeine (L1, seconds TTL) in front of Redis (L2, minutes TTL). Invalidation across L1 copies uses Redis pub/sub to broadcast evictions.

## 7. Redis essentials

**Data types and uses**

| Type | Use |
|------|-----|
| String | Simple values, counters (`INCR`), locks (`SET NX PX`) |
| Hash | Objects with fields (user profile) |
| List | Queues, recent items |
| Set | Unique members, tags, mutual friends (`SINTER`) |
| Sorted set | Leaderboards, delay queues, sliding window rate limits |
| Bitmap / HyperLogLog | Daily active flags / approximate unique counts |
| Stream | Log with consumer groups, lightweight messaging |
| Geo | Nearby search (`GEOSEARCH`) |

**Threading:** command execution is single-threaded (I/O threading exists since 6.0), so each command is atomic and there are no locks inside. Slow commands (`KEYS *`, big `SMEMBERS`) block everyone. Use `SCAN` and avoid huge values.

**Persistence**
- **RDB:** periodic snapshots. Compact, fast restart, can lose minutes.
- **AOF:** log of writes with `fsync` policy (`always`, `everysec`, `no`). `everysec` loses at most about one second.
- Use both for durability. For a pure cache you may use none.

**Scaling and HA**
- **Replication:** async primary to replicas. A failover can lose acknowledged writes.
- **Sentinel:** monitors and promotes a replica automatically (no sharding).
- **Redis Cluster:** 16,384 hash slots split across primaries, each with replicas. Keys map by `CRC16(key) mod 16384`. Multi-key commands need keys in the same slot (use hash tags `{user42}:cart`).

## 8. Spring Boot caching

```java
@Service
public class ProductService {
    @Cacheable(cacheNames = "product", key = "#id", unless = "#result == null")
    public Product get(long id) { return repo.findById(id).orElse(null); }

    @CachePut(cacheNames = "product", key = "#p.id")
    public Product update(Product p) { return repo.save(p); }

    @CacheEvict(cacheNames = "product", key = "#id")
    public void delete(long id) { repo.deleteById(id); }
}
```

Enable with `@EnableCaching`, back it with `RedisCacheManager` and set per-cache TTLs. Caveats: it uses proxies, so self-invocation bypasses the cache (see [IoC and proxies](05-spring-boot/interview/ioc-di.md)); keys and values must be serialisable; `@Cacheable(sync = true)` gives per-key single-flight on a miss; default serialisation is JDK, so configure JSON serialisation for readability and upgrade safety.

## 9. HTTP and CDN caching

`Cache-Control: public, max-age=300`, `ETag` with `If-None-Match` returning `304 Not Modified`, `Vary: Accept-Encoding`. See [REST API basics](07-rest-api/README.md) for conditional requests.

---

## Interview Q&A

**Q1. Cache-aside vs write-through: when do you use which?**  
Cache-aside for read-heavy data where the app controls loading and tolerates short staleness. Write-through when you need the cache always consistent with the DB for reads that follow writes, accepting slower writes. Write-back only when loss of a few writes is acceptable.

**Q2. On update, do you update the cache or delete the key?**  
Delete. Updating the cache on write can race with another writer or a reader refill and leave a stale value. Deleting forces the next read to load the latest committed value.

**Q3. What is a cache stampede and how do you prevent it?**  
Many requests miss on the same expired hot key and hit the DB together. Prevent it with single-flight loading, a short distributed lock, TTL jitter, soft TTL with background refresh, or serving stale data while refreshing.

**Q4. What is cache penetration and how do you stop it?**  
Repeated requests for keys that do not exist skip the cache and load the DB each time. Cache negative results briefly, put a Bloom filter in front, and validate input at the edge.

**Q5. Cache avalanche vs stampede?**  
Stampede is one hot key expiring. Avalanche is many keys expiring together or the whole cache failing. Fix with randomised TTLs, replicas and failover, and protecting the DB with limits and circuit breakers.

**Q6. How do you handle a hot key in Redis Cluster?**  
Add a local cache in front, replicate the key under several suffixed names and read from a random one, or split the value (for counters, shard the counter and sum). Detect with `redis-cli --hotkeys` or monitoring.

**Q7. How do you keep cache and database consistent?**  
Perfect consistency is impractical. Use short TTLs plus delete-on-write, or CDC events to evict. For critical reads use the DB or read-your-writes routing. Accept bounded staleness for the rest and state it in the design.

**Q8. LRU vs LFU?**  
LRU evicts the entry unused for longest and adapts fast to changing access patterns. LFU keeps frequently used entries and resists scans, but can hold old popular items too long. Caffeine's TinyLFU combines frequency with recency.

**Q9. How would you implement an LRU cache in Java?**  
A `HashMap` plus a doubly linked list gives O(1) get and put. Or extend `LinkedHashMap` with `accessOrder=true` and override `removeEldestEntry`. For concurrency wrap with locks or use Caffeine.

**Q10. Redis is single-threaded. How is it fast and what are the risks?**  
In-memory data, efficient structures, and event-loop I/O multiplexing with no lock contention. The risk is that any slow command blocks all clients: avoid `KEYS`, large collections and heavy Lua scripts.

**Q11. RDB vs AOF?**  
RDB is a point-in-time snapshot: compact, fast to load, but you lose data since the last snapshot. AOF logs each write, giving finer durability (`everysec` loses up to about a second) but bigger files and slower restart. Many deployments enable both.

**Q12. Redis Sentinel vs Cluster?**  
Sentinel gives high availability for a single primary dataset (monitoring, failover) without sharding. Cluster shards data across primaries by hash slot and includes failover. Choose Cluster when data or throughput exceed one node.

**Q13. Why might `@Cacheable` not work in your Spring app?**  
Self-invocation within the same class bypasses the proxy, the method is private or final, `@EnableCaching` is missing, or the key or value is not serialisable. Check how you call the method and which `CacheManager` is active.

**Q14. Local cache or Redis?**  
Local for tiny, extremely hot, rarely changing data (config, feature flags) where microseconds matter. Redis for data shared across instances or too big for the heap. Use both with a short L1 TTL for read-heavy workloads.

---

## Say this in 60 seconds

"I use cache-aside by default: read cache, on miss read the DB and fill with a TTL, and on write update the DB and delete the key. I add TTL jitter and single-flight loading against stampedes, cache negatives or use a Bloom filter against penetration, and replicate or locally cache hot keys. Redis gives data structures, atomic single-threaded commands, RDB plus AOF for persistence, and Cluster slots for scale. I accept bounded staleness and say so explicitly. In Spring I use `@Cacheable` with Redis and remember that proxies mean self-invocation skips the cache."

**Next:** [Databases and scaling](08-system-design/databases-and-scaling.md)
