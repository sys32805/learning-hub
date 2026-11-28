# Fundamentals and estimation

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Load balancing and networking](08-system-design/load-balancing-and-networking.md) · [Reliability and security](08-system-design/reliability-and-security.md)

---

## 1. Why estimation matters

Back-of-envelope numbers tell you which architecture you need. 200 QPS fits on one database. 200,000 QPS does not. State assumptions out loud, round to powers of ten, and move on. Interviewers check order of magnitude, not precision.

## 2. Latency numbers every engineer should know

Approximate figures (modern hardware, same data centre):

```text
L1 cache reference                       ~1 ns
Main memory reference                    ~100 ns
Compress 1 KB                            ~2 µs
Read 1 MB sequentially from memory       ~10-50 µs
SSD random read                          ~100 µs
Round trip inside same data centre       ~0.5 ms
Read 1 MB sequentially from SSD          ~0.3-1 ms
HDD seek                                 ~5-10 ms
Round trip India <-> US East             ~200 ms
Round trip within India (Mumbai-Delhi)   ~30-40 ms
```

Conclusions to say out loud:

- Memory is about 1,000x faster than SSD, and SSD is about 100x faster than a cross-region call.
- A network hop costs far more than a CPU instruction. Chatty microservices pay for it.
- Sequential disk I/O is fast. Random I/O is the cost. That is why Kafka and databases use append-only logs.

## 3. Powers of two and units

| Unit | Approx. value |
|------|---------------|
| 1 KB | 10^3 bytes |
| 1 MB | 10^6 bytes |
| 1 GB | 10^9 bytes |
| 1 TB | 10^12 bytes |
| 1 PB | 10^15 bytes |

Seconds in a day: about 86,400, round to **10^5** for speed. A month is about 2.5 million seconds. A year is about 30 million seconds (3 x 10^7).

## 4. QPS estimation recipe

```text
DAU                      = 10 million
Actions per user per day = 10 reads, 1 write
Read QPS  avg = 10M * 10 / 86,400  ≈ 1,150
Write QPS avg = 10M * 1  / 86,400  ≈ 115
Peak factor (2x to 5x)   → read peak ≈ 3,500, write peak ≈ 350
```

Remember:

- **Average vs peak.** Design for peak. Sales events and live matches (an IPL final, a big-billion-days sale) can be 10x normal traffic.
- **Read/write ratio.** Read-heavy systems (URL shortener 100:1, feed 100:1) lean on caches and replicas. Write-heavy systems (logging, metrics, chat) lean on partitioning and append-only storage.

## 5. Storage estimation

```text
Record = 500 bytes, 1 million new records per day
Per day  = 500 MB
Per year = 500 MB * 365 ≈ 180 GB
5 years with replication factor 3 ≈ 2.7 TB
```

Add index overhead (often 20 to 50 percent of data size for relational stores), and plan 30 to 50 percent headroom. One modern database node holds a few TB, so sharding appears when data or write throughput exceeds a single node, not before.

## 6. Bandwidth estimation

```text
Average response = 20 KB, 3,500 peak QPS
Egress = 70 MB/s ≈ 560 Mbps
```

Images and video change the picture: serve them via a CDN, store them in object storage (S3), and keep only metadata in the database.

## 7. Memory (cache) estimation

The 80/20 rule: 20 percent of keys serve 80 percent of reads. If daily unique read data is 100 GB, caching the hot 20 percent needs about 20 GB. That fits on one Redis node (commonly 25 to 100 GB usable), but plan replicas.

## 8. Availability and the nines

| Availability | Downtime per year | Downtime per month |
|--------------|-------------------|--------------------|
| 99% | 3.65 days | 7.3 hours |
| 99.9% (three nines) | 8.76 hours | 43.8 min |
| 99.99% (four nines) | 52.6 min | 4.4 min |
| 99.999% | 5.26 min | 26 sec |

Serial components multiply: two services at 99.9% each give about 99.8%. Parallel redundancy improves it: two independent replicas at 99.9% each give 1 - (0.001 x 0.001) = 99.9999%, assuming independent failures (which is rarely fully true, because of shared deployments and shared config).

## 9. SLI, SLO, SLA

- **SLI** (indicator): a measured value, for example the share of requests under 300 ms.
- **SLO** (objective): the internal target, for example 99.9% of requests under 300 ms over 30 days.
- **SLA** (agreement): the contractual promise with penalties. It is always looser than the SLO.
- **Error budget:** 100% minus SLO. With a 99.9% SLO you may fail 0.1% of requests. If you burn the budget, freeze risky releases.

Prefer **percentiles (p95, p99)** over averages. An average of 100 ms can hide a p99 of 3 seconds. Fan-out makes it worse: if a request calls 10 services in parallel and each has a p99 of 1 s, about 10 percent of user requests see a slow call.

## 10. Vertical vs horizontal scaling

| | Vertical (scale up) | Horizontal (scale out) |
|---|---------------------|------------------------|
| How | Bigger machine | More machines |
| Limit | Hardware ceiling, cost grows non-linearly | Practically unbounded |
| Failure | Single point of failure | Survives node loss |
| Complexity | Low | Needs LB, partitioning, consistency design |
| Good for | First step, relational primary | Stateless tiers, caches, sharded stores |

## 11. Stateless services

A stateless service keeps no per-user data in process memory between requests. Any instance can serve any request, so you can add or kill instances freely behind a load balancer.

How to get there:

- Move sessions to Redis, or use a signed token (JWT) that the client carries.
- Keep uploads in object storage, not on local disk.
- Keep schedulers and caches that must be unique in a separate component, or guard them with a distributed lock (see [Distributed systems theory](08-system-design/distributed-systems-theory.md)).

In Spring Boot, that means no `HttpSession` state without Spring Session, no `static` mutable maps for business data, and no local file writes you depend on later.

## 12. Throughput vs latency

- **Latency:** time for one request. **Throughput:** requests per second.
- Batching raises throughput and raises latency (Kafka producer `linger.ms`, JDBC batch inserts).
- Little's Law: `concurrent requests = throughput x latency`. 1,000 QPS at 200 ms latency means about 200 requests in flight, so you need at least that many threads or connections available. This is how you size thread pools and DB connection pools.

## 13. Back-of-envelope example: photo upload service

```text
50 M users, 10 M DAU, 2 uploads/day average, 2 MB per photo
Uploads/day  = 20 M → 230 QPS avg, ~700 peak
Storage/day  = 40 TB → ~14.6 PB/year (before replication/compression)
Ingress peak = 700 * 2 MB = 1.4 GB/s
```

Conclusion to state: this needs object storage, direct client-to-storage uploads with pre-signed URLs (so the app tier does not carry the bytes), async thumbnail workers, and a CDN for reads.

---

## Interview Q&A

**Q1. How do you approach a back-of-envelope estimation?**  
State assumptions (DAU, actions per user, record size), convert to QPS using 10^5 seconds per day, apply a peak factor of 2x to 5x, then derive storage, bandwidth and cache size. Finish by saying which design decision each number drives, for example "3,500 peak read QPS means one database will not do, so I add a cache and replicas".

**Q2. Why design for peak and not average?**  
Failures happen at peak. Capacity planned on the average gives you outages during sales, match days or salary-credit days. Use autoscaling for the elastic part and keep headroom for stateful parts that scale slowly.

**Q3. What is the difference between SLA, SLO and SLI?**  
SLI is the measurement, SLO is the internal target on that measurement, and SLA is the external contract with penalties. The SLA is set looser than the SLO so you have room to react before you owe credits.

**Q4. What is an error budget and how is it used?**  
It is the allowed unreliability (100% minus SLO). If the budget is consumed, the team slows feature releases and works on reliability. If it is unused, the team can ship faster. It turns a reliability argument into a number.

**Q5. Why use p99 latency instead of the average?**  
Averages hide tail latency. Users and callers experience the slow tail, and fan-out calls amplify it because the slowest dependency determines the overall time. Track p50, p95 and p99.

**Q6. Two services each at 99.9% in a call chain. What is the combined availability?**  
About 99.8%, because availabilities multiply for serial dependencies. Reduce it with timeouts, fallbacks, caching, and by removing synchronous hops that are not needed.

**Q7. When do you move from vertical to horizontal scaling?**  
Vertical first while it is cheap and simple. Go horizontal when you hit the hardware ceiling, need fault tolerance, or the cost curve turns steep. Stateless tiers go horizontal early. Databases go horizontal last (replicas first, then sharding).

**Q8. What makes a service stateless and why does it matter?**  
No request-specific data kept in memory between requests. Then any instance can handle any request, the LB can use simple algorithms, deploys and autoscaling are safe, and node loss loses nothing. Session data goes to Redis or into a token.

**Q9. How do you size a thread pool or connection pool?**  
Use Little's Law: concurrency = throughput x latency. For CPU-bound work, about the number of cores. For I/O-bound work, cores x (1 + wait/compute). For DB pools, keep them small. A pool of 10 to 20 per instance is often right, because the database is the shared limit (see [JPA and Hikari notes](05-spring-boot/interview/jpa-hibernate.md)).

**Q10. Read-heavy vs write-heavy: how does the design change?**  
Read-heavy: caches, read replicas, CDN, denormalised read models. Write-heavy: partition or shard on write path, append-only logs, batching, queues to smooth bursts, LSM-tree stores such as Cassandra. State the ratio early because it picks the pattern.

**Q11. How much data can one database node hold and when do you shard?**  
A typical single relational node handles a few TB and several thousand simple QPS, depending on hardware and query shape. Shard when write throughput, data size or working set stops fitting, after you tried indexing, caching, read replicas and archiving old data.

**Q12. Throughput vs latency trade-off example?**  
Batching: a Kafka producer with `linger.ms=20` groups messages and raises throughput, but each message waits up to 20 ms. Choose by the business requirement. Payments want low latency, analytics ingestion wants throughput.

---

## Say this in 60 seconds

"I clarify requirements, then estimate. I take DAU times actions per user and divide by 10^5 seconds a day to get QPS, then multiply by 2 to 5 for peak. Storage is record size times writes times retention times replication. I use the 80/20 rule to size the cache. I design for peak and p99, not the average. Availability multiplies across serial dependencies, so I cut synchronous hops and add timeouts and fallbacks. I keep application services stateless so I can scale them horizontally, and I scale stateful parts in the order: index, cache, replicas, then shard."

**Next:** [Load balancing and networking](08-system-design/load-balancing-and-networking.md)
