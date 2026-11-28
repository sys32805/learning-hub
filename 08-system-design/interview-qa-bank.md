# System design — rapid-fire Q&A bank

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**How to use:** cover the answer, say it aloud in 20 to 30 seconds, then compare. Each question is tagged by topic and points to the page with the full explanation.

---

## A. Fundamentals and scaling  
*Pages: [Fundamentals](08-system-design/fundamentals-and-estimation.md) · [Load balancing](08-system-design/load-balancing-and-networking.md)*

**Q1. [Scaling] Where do you start when a service gets slow under load?**  
Measure first: find the bottleneck with metrics and traces (CPU, DB time, lock waits, GC, connection pool). Then fix in cheap-to-expensive order: query and index fixes, caching, async work, read replicas, horizontal scaling of stateless tiers, and sharding last.

**Q2. [Scaling] What makes a service horizontally scalable?**  
It is stateless: sessions in Redis or tokens, files in object storage, no local mutable state. Then a load balancer can add and remove instances freely.

**Q3. [Estimation] 50 million DAU, 5 requests per user per day. What QPS?**  
250 million per day divided by about 10^5 seconds gives roughly 2,500 average QPS. With a 3x peak factor, plan for about 7,500 QPS.

**Q4. [Availability] What does 99.99% availability allow per month?**  
About 4.4 minutes of downtime. That forces redundancy across zones, automated failover and safe deployments, because a manual runbook alone takes longer.

**Q5. [Latency] Why track p99 and not the average?**  
Average hides the slow tail. Users hit the tail often, and fan-out calls amplify it, because the slowest dependency decides the response time.

**Q6. [Load balancing] When would you use consistent hashing at the load balancer?**  
When requests for the same key should hit the same node, for example local caches or sharded in-memory state, while limiting remapping when nodes join or leave.

**Q7. [Networking] How do you choose between WebSocket, SSE and long polling?**  
SSE for server-to-client updates over plain HTTP, WebSocket for low-latency two-way traffic, long polling when intermediaries block both. See [chat system](08-system-design/case-chat-system.md).

**Q8. [CDN] How do you cache static assets forever and still deploy instantly?**  
Content-hash the file names (`app.3f9a1c.js`), set a long `max-age` and `immutable`, and keep the HTML short-lived so it points to the new hashed files.

---

## B. Caching  
*Page: [Caching](08-system-design/caching.md)*

**Q9. [Cache] Cache-aside versus write-through?**  
Cache-aside loads on a miss and deletes on write: simple and tolerant of cache failure. Write-through writes to the cache and DB together: reads after writes are fresh, writes are slower.

**Q10. [Cache] Stampede on a hot key: what do you do?**  
Single-flight loading so one request refills the key, TTL jitter, early refresh in the background, or serving stale while revalidating.

**Q11. [Cache] How do you stop requests for non-existent keys from hitting the DB?**  
Cache a negative result for a short time, use a Bloom filter of valid keys, and validate input at the edge.

**Q12. [Cache] Redis single-threaded: why is it still fast, and what can go wrong?**  
Memory-resident data and efficient event-loop I/O with no lock contention. One slow command (`KEYS`, huge collection, long Lua script) blocks everyone.

**Q13. [Cache] How would you cache per-user data for 100 million users?**  
Cache only active users with a TTL, store compact values, use hash tags to keep related keys on one shard, and size memory from the active set. Evict with LRU or LFU.

---

## C. Databases  
*Page: [Databases and scaling](08-system-design/databases-and-scaling.md)*

**Q14. [DB] When do you shard, and how do you pick the key?**  
After indexing, caching, replicas and archiving are exhausted. Pick a high-cardinality key present in most queries (like `user_id`), hash it over many logical shards, and avoid time-based or skewed keys.

**Q15. [DB] Replication lag is breaking read-your-writes. Fix?**  
Route the user's reads to the primary for a short window after a write, or read from a replica only after it has applied the writer's log position.

**Q16. [DB] How do you add a column to a 2 TB table without downtime?**  
Add it as nullable (a metadata-only change in modern engines or use an online schema tool), backfill in batches, deploy code that handles both, then add constraints. Never lock the table during peak.

**Q17. [DB] Why are offset pagination queries slow at depth?**  
The database still reads and discards all skipped rows. Use keyset pagination: `WHERE id < :last ORDER BY id DESC LIMIT 20`.

**Q18. [DB] Prevent a lost update on an inventory counter?**  
An atomic update such as `SET qty = qty - 1 WHERE qty > 0`, `SELECT FOR UPDATE`, or a version column with retry.

**Q19. [DB] SQL or NoSQL for an order system?**  
SQL for orders and payments because of transactions, constraints and joins. Add Redis for caches and Elasticsearch for search. Choose by access patterns, not fashion.

**Q20. [DB] What is a covering index and when does it help?**  
An index containing all columns a query needs, so the table is never read. It helps hot read queries that select few columns.

---

## D. Distributed systems  
*Page: [Distributed systems theory](08-system-design/distributed-systems-theory.md)*

**Q21. [CAP] Explain CAP with an example.**  
During a partition, a bank ledger refuses writes on the minority side (CP), while a social feed keeps serving possibly stale data (AP). Without a partition you can have both.

**Q22. [PACELC] What does PACELC add to CAP?**  
When there is no partition, you still trade latency for consistency, for example waiting for replicas before acknowledging a write.

**Q23. [Consensus] Why does Raft need a majority?**  
Any two majorities overlap, so a committed entry is always known to at least one node in any later majority, which prevents two leaders committing conflicting logs.

**Q24. [Idempotency] How do you make a POST safe to retry?**  
The client sends an idempotency key. The server stores key and response under a unique constraint and replays the stored response for repeats.

**Q25. [Locks] Can you rely on a Redis lock for correctness?**  
Not alone. Pauses or clock issues can leave two holders. Use fencing tokens, DB constraints or conditional writes for correctness, and the lock only to reduce duplicate work.

**Q26. [Saga] Choreography or orchestration?**  
Choreography for few steps and loose coupling. Orchestration for long flows where you need visibility, timeouts and central error handling.

**Q27. [Outbox] What problem does the outbox solve?**  
Atomically saving state and publishing an event. The event is written to an outbox table in the same transaction and published later by a relay or CDC.

**Q28. [Clocks] Why not order events by wall-clock timestamps?**  
Clocks drift and are not synchronised exactly, so different nodes disagree. Use logical or vector clocks, or a single sequencer per entity.

---

## E. Messaging  
*Page: [Messaging and streaming](08-system-design/messaging-and-streaming.md)*

**Q29. [Kafka] How is ordering guaranteed?**  
Only within a partition. Use a key such as `orderId` so related messages share a partition.

**Q30. [Kafka] A consumer group has 10 consumers and a topic has 6 partitions. What happens?**  
Six consumers get one partition each and four sit idle, because a partition is read by one consumer per group. Add partitions to scale.

**Q31. [Kafka] Settings for no data loss?**  
`acks=all`, `min.insync.replicas=2`, replication factor 3, idempotent producer, and `unclean.leader.election.enable=false`.

**Q32. [Kafka] Consumer lag keeps growing. Steps?**  
Check handler latency and downstream dependencies, scale consumers up to the partition count, batch work, add partitions if needed, and look for rebalance storms caused by long processing.

**Q33. [Queue] How do you handle a poison message?**  
Bounded retries with backoff, then dead-letter it with error details, and alert. Use an error-handling deserializer so bad payloads do not block the partition.

**Q34. [Queue] Kafka or RabbitMQ for background email jobs?**  
RabbitMQ or SQS fit task queues with per-message ack, delays and routing. Kafka fits when you need replay, high throughput or multiple consumers of the same stream.

---

## F. Microservices and reliability  
*Pages: [Microservices](08-system-design/microservices-architecture.md) · [Reliability and security](08-system-design/reliability-and-security.md)*

**Q35. [Resilience] Order of timeout, retry, circuit breaker?**  
Each attempt has a timeout, retries wrap attempts with backoff and jitter, and the circuit breaker wraps retries so that a failing dependency stops receiving calls and retries do not pile on.

**Q36. [Resilience] How do you stop a retry storm?**  
Cap attempts, use exponential backoff with jitter, retry only idempotent calls, add a circuit breaker and a retry budget (for example at most 10% extra traffic), and shed load at the server.

**Q37. [Rate limiting] Token bucket versus fixed window?**  
Token bucket allows controlled bursts and avoids double-limit spikes at window boundaries. Fixed window is simplest but admits up to twice the limit around a boundary. See [rate limiter](08-system-design/case-rate-limiter.md).

**Q38. [Microservices] How do you find out which service is slow in a chain?**  
Distributed tracing: propagate a trace ID, look at the span tree and p99 per span. Pair with per-endpoint RED metrics and structured logs by trace ID.

**Q39. [Deployment] Canary or blue-green?**  
Canary limits blast radius by sending a small share of traffic first, needing good metrics. Blue-green gives instant switch and rollback with double the infrastructure.

**Q40. [DR] RPO of 1 minute and RTO of 15 minutes: what design?**  
Continuous cross-region replication (async) for RPO of about a minute, and a warm standby with automated or runbook failover for RTO, plus tested restores.

**Q41. [Security] How do you secure service-to-service traffic?**  
mTLS with short-lived certificates, scoped service tokens, network policies, and authorisation checks in each service rather than trust in the network.

---

## G. Design prompts (two-minute outlines)

**Q42. [Design] Design a URL shortener.**  
Base62 codes from a key service, key-value store sharded by code, Redis in front, 302 redirects, async click analytics, rate-limited creation. Full version: [URL shortener](08-system-design/case-url-shortener.md).

**Q43. [Design] Design a rate limiter.**  
Token bucket in Redis updated by a Lua script, rules cached from a config service, 429 with Retry-After, fail open or closed per endpoint. See [rate limiter](08-system-design/case-rate-limiter.md).

**Q44. [Design] Design a notification system.**  
API with idempotency, preferences and templates, priority Kafka topics, channel workers with provider failover and DLQ, webhooks for delivery state. See [notifications](08-system-design/case-notification-system.md).

**Q45. [Design] Design WhatsApp.**  
WebSocket gateways, a session registry in Redis, per-conversation sequence numbers, persist-then-deliver, offline inbox plus push, wide-column storage. See [chat](08-system-design/case-chat-system.md).

**Q46. [Design] Design checkout and payments.**  
Saga over order, inventory and payment, atomic stock reservation with expiry, idempotent payment with webhook truth and reconciliation, outbox events. See [order and payment](08-system-design/case-ecommerce-order-payment.md).

**Q47. [Design] Design a news feed.**  
Hybrid fan-out: push to active followers' Redis feeds, pull for celebrities, hydrate IDs in batch, cursor pagination. See [news feed](08-system-design/case-news-feed-twitter.md).

**Q48. [Design] Design a distributed key-value store.**  
Consistent hashing with virtual nodes, N replicas with tunable W and R, LSM storage, gossip, hinted handoff, Merkle repair. See [KV store](08-system-design/case-distributed-cache-or-kv-store.md).

**Q49. [Design] Design Uber matching.**  
Streaming locations into a geospatial index per city, nearest-driver query with road ETA, one offer at a time, atomic driver reservation. See [ride hailing](08-system-design/case-ride-hailing-or-booking.md).

**Q50. [Design] Design seat booking without double booking.**  
Conditional atomic seat hold with expiry, idempotent payment confirmation, automatic refund if the hold expired, waiting room for spikes. See [booking](08-system-design/case-ride-hailing-or-booking.md).

---

## H. Spring Boot tie-ins (backend interviews love these)

**Q51. [Spring] How do you implement idempotency in a Spring REST API?**  
A filter or aspect reads `Idempotency-Key`, checks a table or Redis with a unique key, stores the response, and returns it on repeats. Ensure the store and the business change commit together.

**Q52. [Spring] How do you publish events reliably from a `@Transactional` service?**  
Write an outbox row in the same transaction. A scheduled poller or Debezium publishes it. Or use `@TransactionalEventListener(phase = AFTER_COMMIT)` when losing the event on a crash is acceptable.

**Q53. [Spring] How do you protect a downstream call from a slow dependency?**  
Resilience4j timeout, circuit breaker, bulkhead and retry, with a fallback, plus metrics through Micrometer. See [microservices](08-system-design/microservices-architecture.md) and [Spring core basics](05-spring-boot/interview/core-basics.md).

**Q54. [Spring] How do you cache safely in Spring?**  
`@Cacheable` on a proxied bean method with a Redis cache manager, explicit TTLs, `@CacheEvict` on writes, JSON serialisation, and awareness that self-invocation skips the cache.

---

## Say this in 60 seconds (the meta-answer)

"I clarify requirements and numbers, sketch the simplest design that meets them, then deepen where the interviewer points. I state trade-offs explicitly, name failure modes and how I detect and recover from them, and keep money and stock paths strongly consistent with idempotency while everything else is eventually consistent."

**Back to:** [System Design home](08-system-design/README.md)
