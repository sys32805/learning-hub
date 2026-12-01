# System Design — interview home

**Level:** SDE-2 / SDE-3 (about 30 LPA loops in India)  
**Code projects:** [05-spring-boot on GitHub](https://github.com/sys32805/learning-hub/tree/main/05-spring-boot)  
**Related:** [Spring Boot interview home](05-spring-boot/interview/README.md) · [REST API](07-rest-api/README.md) · [Senior roadmap](03-dsa-and-interview/INTERVIEW-PREP.md)

A system design round is 45 to 60 minutes. The interviewer wants to see how you structure an open problem, pick trade-offs, and defend them. You are not expected to produce one right answer.

---

## Daily revision order (~30–45 min/topic)

| Day | Topic | Page |
|-----|-------|------|
| 1 | Estimation, latency numbers, availability, scaling basics | [Fundamentals and estimation](08-system-design/fundamentals-and-estimation.md) |
| 2 | Load balancers, API gateway, CDN, DNS, WebSockets | [Load balancing and networking](08-system-design/load-balancing-and-networking.md) |
| 3 | Cache patterns, Redis, stampede, invalidation | [Caching](08-system-design/caching.md) |
| 4 | Indexing, replication, sharding, isolation levels | [Databases and scaling](08-system-design/databases-and-scaling.md) |
| 5 | CAP, PACELC, consensus, locks, 2PC vs Saga | [Distributed systems theory](08-system-design/distributed-systems-theory.md) |
| 6 | Kafka internals, delivery semantics, DLQ | [Messaging and streaming](08-system-design/messaging-and-streaming.md) |
| 7 | Microservices, resilience, observability, deployment | [Microservices architecture](08-system-design/microservices-architecture.md) |
| 8 | Rate limiting, DR, multi-region, security | [Reliability and security](08-system-design/reliability-and-security.md) |
| 9 | Case: URL shortener, rate limiter | [URL shortener](08-system-design/case-url-shortener.md) · [Rate limiter](08-system-design/case-rate-limiter.md) |
| 10 | Case: notifications, chat | [Notification system](08-system-design/case-notification-system.md) · [Chat system](08-system-design/case-chat-system.md) |
| 11 | Case: e-commerce order and payment | [Order and payment](08-system-design/case-ecommerce-order-payment.md) |
| 12 | Case: news feed | [News feed](08-system-design/case-news-feed-twitter.md) |
| 13 | Case: key-value store, ride hailing / booking | [Distributed KV store](08-system-design/case-distributed-cache-or-kv-store.md) · [Ride hailing](08-system-design/case-ride-hailing-or-booking.md) |
| 14 | Rapid fire | [Q&A bank](08-system-design/interview-qa-bank.md) |

---

## The interview framework (use it every time)

1. **Clarify requirements (5 min).** Functional (what the system does) and non-functional (scale, latency, availability, consistency, durability). Ask what is out of scope.
2. **Estimate (3–5 min).** Users, QPS (average and peak), read/write ratio, storage per year, bandwidth. Round aggressively. The numbers decide whether you need sharding or a cache, so state which decision each number drives.
3. **API and data model (5 min).** Three to six endpoints with idempotency in mind. Pick the primary store and the access patterns that drive the schema.
4. **High-level design (10 min).** Boxes and arrows: clients, LB, services, cache, DB, queue, workers. Walk one write and one read end to end.
5. **Deep dive (15–20 min).** The interviewer picks one or two components. Typical: sharding key, cache invalidation, fan-out, consistency, failure of a node.
6. **Bottlenecks and trade-offs (5 min).** Single points of failure, hot keys, monitoring, what you would change at 10x scale.

### What senior candidates do differently

- They state trade-offs explicitly ("I choose eventual consistency here because a stale feed for a few seconds is acceptable").
- They drive the conversation instead of waiting for prompts.
- They name failure modes: what happens when the cache is down, the broker lags, a region fails.
- They tie answers to real experience ("in our order service we used an outbox table to avoid dual writes").

---

## How to use these pages

1. Read the numbered concept sections once.
2. Close the page and draw the design on paper in 10 minutes.
3. Answer the **Interview Q&A** aloud.
4. Revisit with the "Say this in 60 seconds" block the night before.

## Tools to practice with

Draw with boxes only. Do not spend time on tools. Practice saying numbers out loud: "10 million DAU, 10 requests each per day, about 1,200 QPS average and 3,500 peak".

---

## Related tracks

- Low-level design (classes, patterns) lives under [OOPs](03-dsa-and-interview/oops/README.md), see [Design patterns](03-dsa-and-interview/oops/design-patterns.md) and [SOLID](03-dsa-and-interview/oops/solid.md).
- Spring side of resilience, transactions and security lives in [Spring Boot interview](05-spring-boot/interview/README.md).
- HTTP API design: [REST API basics](07-rest-api/README.md) and [REST interview questions](07-rest-api/interview-questions.md).

**Next:** [Fundamentals and estimation](08-system-design/fundamentals-and-estimation.md)

---

## More cases (days 15 to 17)
| Day | Case | Page |
|-----|------|------|
| 15 | Distributed job scheduler (claiming, leases, retries) | [Job scheduler](08-system-design/case-job-scheduler.md) |
| 16 | Search autocomplete (trie, top-K, snapshots) | [Typeahead search](08-system-design/case-typeahead-search.md) |
| 17 | File storage and sharing (chunking, dedupe, sync) | [File storage](08-system-design/case-file-storage.md) |

## Answer framework (use for every case)
1. **Requirements:** functional, non-functional, out of scope. Ask clarifying questions for 3 to 5 minutes.
2. **Estimation:** users, requests per second, storage, bandwidth. Round numbers, show your working.
3. **API and data model:** the few key endpoints and tables.
4. **High-level design:** boxes and arrows, one request traced end to end.
5. **Deep dive:** the hardest 1 or 2 components (the interviewer will steer you).
6. **Bottlenecks and failures:** what breaks first, how you detect and recover.
7. **Trade-offs:** say what you chose, what you gave up, and what you would change at 10x scale.
