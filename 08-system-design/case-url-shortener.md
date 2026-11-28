# Case study: URL shortener (bit.ly style)

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Caching](08-system-design/caching.md) · [Databases and scaling](08-system-design/databases-and-scaling.md) · [Fundamentals](08-system-design/fundamentals-and-estimation.md)

---

## 1. Requirements

**Functional**
- Create a short URL from a long URL (optional custom alias, optional expiry).
- Redirect a short URL to the long URL.
- Optional: click analytics, delete or disable a link, per-user dashboard.

**Non-functional**
- Very high read availability (a broken redirect is a broken link on the internet).
- Redirect latency under 50 ms at p99 (excluding network).
- Read-heavy: about 100:1 reads to writes.
- Short codes must be unpredictable enough not to be enumerated trivially, and unique.
- Eventual consistency for analytics is acceptable. Creation must be durable.

Out of scope for the first pass: user accounts, abuse detection (mention later).

## 2. Estimation

```text
New URLs         = 100 M / month → ~40 writes/s avg, ~120 peak
Redirects (100x) = 10 B / month  → ~4,000 reads/s avg, ~12,000 peak
Record size      ~ 500 B (short code, long URL up to 2 KB worst case, timestamps, owner)
Storage / 5 yrs  = 100 M * 12 * 5 = 6 B records * 500 B ≈ 3 TB
Cache (20% hot)  : ~12,000 peak rps; hot set of ~100 M entries * 500 B ≈ 50 GB → fits in a Redis cluster
```

Short code length: base62 (a-z, A-Z, 0-9). 62^7 ≈ 3.5 trillion codes, which is more than the 6 B needed with a large margin. 7 characters is enough.

## 3. API

```http
POST /api/v1/urls
Authorization: Bearer <token>
{ "longUrl": "https://example.com/a/very/long/path", "customAlias": "promo", "expiresAt": "2026-12-31T00:00:00Z" }

201 Created
{ "shortUrl": "https://sho.rt/aZ3x9Qk", "expiresAt": "2026-12-31T00:00:00Z" }

GET /{code}   →  302 Found, Location: <long url>
DELETE /api/v1/urls/{code}
```

**301 vs 302:** 301 (permanent) is cached by browsers, so later clicks never reach you (less load, but analytics is lost and you cannot change or expire the link). 302 (temporary) keeps every click visible. Choose 302 if you need analytics or expiry, and say so.

## 4. Data model

```sql
CREATE TABLE url_mapping (
  short_code  VARCHAR(10) PRIMARY KEY,
  long_url    VARCHAR(2048) NOT NULL,
  user_id     BIGINT,
  created_at  TIMESTAMP NOT NULL,
  expires_at  TIMESTAMP NULL
);
```

Access pattern: lookup by `short_code` only, plus occasional list by user. That is a key-value access pattern, so a sharded relational store, DynamoDB or Cassandra all work. For the interview: start with PostgreSQL or MySQL, shard by `short_code` hash when needed, mention DynamoDB as an alternative for effortless scaling.

## 5. High-level design

```text
                +---------+      +-----------------+
 Client ------> |   CDN   | ---> | Load balancer   |
                +---------+      +--------+--------+
                                          |
                    +---------------------+--------------------+
                    |                                          |
            +-------v-------+                          +-------v--------+
            | Redirect svc  |  (read path, stateless)  | Create svc     | (write path)
            +---+-------+---+                          +---+-------+----+
                |       |                                  |       |
        hit +---v--+    | miss                             |   +---v--------+
            | Redis|    |                                  |   | ID / key   |
            +------+  +-v-----------+  <------ write ------+   | generator  |
                      | URL DB      |                          +------------+
                      | (sharded)   |
                      +-------------+
   Redirect svc ---> Kafka "clicks" ---> analytics consumers ---> OLAP store
```

Flow: a redirect checks Redis, falls back to the DB on a miss, repopulates the cache, and emits a click event asynchronously. Creation generates a code, writes the row, and optionally warms the cache.

## 6. Deep dive: generating the short code

### Option A: hash and truncate
`base62(md5(longUrl)).substring(0, 7)`. Problems: collisions (two URLs share the prefix) need a check and retry with a salt, and identical long URLs produce identical codes, which may or may not be wanted.

### Option B: counter and base62 encode
A global counter gives unique IDs, and base62 encoding makes them short. No collisions. Downside: sequential codes are guessable and enumerable, and a single counter is a bottleneck.

```java
static final String ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
static String encode(long n) {
    StringBuilder sb = new StringBuilder();
    do { sb.append(ALPHABET.charAt((int)(n % 62))); n /= 62; } while (n > 0);
    return sb.reverse().toString();
}
```

### Option C: pre-generated key service (KGS)
A separate service generates random unique 7-character keys offline and stores them in a table with an `used` flag. App servers fetch a batch (say 1,000 keys) and hand them out from memory. No collisions and no hot counter. Risks: lost keys when a server dies mid-batch (acceptable, the keyspace is huge) and the KGS is a dependency (run it replicated, batches let app servers keep working during short KGS outages).

### Option D: range allocation with Snowflake-like IDs
Each app instance leases a range of counter values (for example 1 million) from ZooKeeper or a DB row, and encodes locally. To avoid guessable codes, pass the ID through a reversible bijective scramble (a Feistel network, or XOR and multiply with a secret) before base62. Good balance of simplicity and unpredictability.

I would choose **C or D**. Say why: no collision checks on the write path and no single hot counter.

**Custom alias:** insert with a unique constraint on `short_code`, and return `409 Conflict` if it exists. Reserve a prefix or length range for system codes so generated codes cannot collide with aliases.

## 7. Deep dive: the read path and caching

- Read-through cache-aside in Redis keyed by `short_code`, with TTL (for example 24 h) and the expiry timestamp checked on read.
- Cache negative lookups briefly (30 to 60 s) against scanners guessing codes (cache penetration). A Bloom filter of existing codes in front of the DB also works.
- LRU eviction. With the 80/20 rule, around 20% of the data gives 80%+ hits.
- Extremely popular links (a viral post): hot key. Add a small in-process cache (Caffeine, 1 to 5 s) in front of Redis, and let the CDN cache 302 responses for a short time if analytics tolerates it.
- Redirect service is stateless and autoscaled. The DB sees mostly cache misses, so a couple of read replicas suffice.

## 8. Deep dive: analytics

Do not write a DB row per click on the redirect path. Publish `ClickEvent(code, ts, ip, userAgent, referrer)` to Kafka asynchronously (fire and forget with a bounded buffer, dropping events under extreme load is acceptable). Consumers aggregate in windows and write counters to ClickHouse or a time-series store, and a batch job produces daily reports. Counters per code per day can live in Redis (`INCR`) and be flushed periodically.

## 9. Expiry and cleanup

Check `expires_at` on read, so expired links return `404` or `410 Gone` immediately. A background job (or TTL index in Cassandra and DynamoDB) deletes expired rows later. Return expired codes to the pool only after a long cooling period, or never (the space is large).

## 10. Scaling the database

3 TB over 5 years fits one big node, but for write throughput and HA: primary with replicas first. When needed, shard by hash of `short_code` using consistent hashing and many logical shards. Since lookups are always by code, there are no cross-shard queries. The per-user listing needs a secondary index table `(user_id, created_at) → code`, written asynchronously.

## 11. Trade-offs and bottlenecks

| Decision | Trade-off |
|----------|-----------|
| 302 over 301 | Analytics and control vs more load |
| KGS | Extra service vs no collisions, fast writes |
| Async analytics | Possible lost clicks vs fast redirects |
| Cache TTL | Staleness after delete or edit vs hit rate. Delete the cache key on edit or disable |
| SQL vs NoSQL | Simple ops and joins vs effortless horizontal scale |

Security and abuse: validate URLs (schemes `http` and `https` only, block `javascript:`), check against malware lists (Google Safe Browsing), rate limit creation per user and IP ([rate limiter](08-system-design/case-rate-limiter.md)), and avoid open redirect misuse by showing an interstitial for suspicious domains.

## 12. Follow-up questions

- How would you support the same long URL returning the same short code? (Lookup index on a hash of the long URL, at the cost of an extra write-path read.)
- How do you handle 10x traffic? (More cache nodes, CDN caching of redirects, more replicas.)
- How do you make it multi-region? (Replicate the mapping table asynchronously, serve redirects locally with the writes going to a home region or a globally replicated store such as DynamoDB global tables.)
- How would you prevent enumeration of codes? (Random keys through a KGS, scramble counters, rate limit 404s per IP.)

---

## Interview Q&A

**Q1. Why base62 and 7 characters?**  
62^7 is about 3.5 trillion combinations, far above the 6 billion records over 5 years, so collisions in random generation are rare and codes stay short and URL-safe.

**Q2. How do you guarantee uniqueness across many app servers?**  
Pre-generated keys from a key service, or per-instance leased counter ranges with scrambling. Both avoid collision checks. If using hashing, rely on a unique constraint and retry with a salt.

**Q3. 301 or 302?**  
302 if you need analytics, expiry or the ability to change the target, because every click returns to your service. 301 reduces load but browsers cache it permanently.

**Q4. How do you scale reads?**  
CDN and Redis cache with an LRU policy, a local cache for hot keys, stateless redirect servers, and read replicas. Reads are about 100 times the writes and 20% of links get most traffic.

**Q5. How would you shard the database?**  
By hash of the short code, since all lookups use it. Many logical shards mapped to physical nodes, consistent hashing to move few keys when adding nodes.

**Q6. How do you handle analytics without slowing redirects?**  
Emit click events to Kafka asynchronously and aggregate downstream. The redirect path does not wait for the broker beyond a bounded buffer.

**Q7. What happens when the cache is down?**  
Redirects fall back to the DB. Protect it with a circuit breaker and request coalescing, and a local cache for the hottest codes. Run Redis with replicas and automatic failover to avoid that case.

**Q8. How do you stop abuse (phishing, spam)?**  
Authenticated creation, rate limits, URL validation and reputation checks, the ability to disable links quickly (and delete cache entries), and reporting workflows.

**Q9. Custom aliases: how do you avoid collisions with generated codes?**  
A unique constraint on the code, a separate namespace or length for aliases, and `409` on conflict.

**Q10. How do you delete or expire a link in a cached system?**  
Update the row, delete the cache key, and check `expires_at` at read time so a cached entry cannot outlive expiry. TTL on the cache entry is capped by the expiry time.

---

## Say this in 60 seconds

"Reads dominate at about 100 to 1, so the redirect path is cache first: CDN, Redis and a local cache for hot codes, with the DB behind it. Codes are 7 characters base62 from a key generation service or leased counter ranges with scrambling, so there are no collisions on the write path. I return 302 to keep analytics and expiry control, and stream click events to Kafka asynchronously. The store is key-value by code, sharded by hash with replicas, and I mention abuse controls and rate limiting at creation."

**Next:** [Case: rate limiter](08-system-design/case-rate-limiter.md)
