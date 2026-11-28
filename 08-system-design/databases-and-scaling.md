# Databases and scaling

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Caching](08-system-design/caching.md) · [Distributed systems theory](08-system-design/distributed-systems-theory.md) · [JPA / Hibernate](05-spring-boot/interview/jpa-hibernate.md)

---

## 1. SQL vs NoSQL: how to choose

| Need | Lean to |
|------|---------|
| Transactions across rows/tables, joins, ad-hoc queries | Relational (PostgreSQL, MySQL) |
| Huge write throughput, simple access by key, horizontal scale | Wide-column (Cassandra, DynamoDB) |
| Flexible documents, nested data, one aggregate per read | Document (MongoDB) |
| Sub-millisecond lookups, counters, sessions | Key-value / in-memory (Redis) |
| Relationships are the query (friends of friends) | Graph (Neo4j) |
| Full-text search, log analytics | Search engine (Elasticsearch / OpenSearch) |
| Time-series metrics | TSDB (Prometheus, InfluxDB, TimescaleDB) |
| Large files | Object storage (S3) plus metadata in a DB |

Say the access pattern first, then the store. "We always read an order by id and list orders by user" is a better argument than "NoSQL scales". A single well-tuned PostgreSQL node handles more than most interview problems need.

## 2. Indexing

An index is a separate sorted structure that lets the database find rows without scanning the whole table.

- **B+Tree** (default in MySQL InnoDB and PostgreSQL): balanced tree, leaves hold keys in order and are linked. Good for equality, range, `ORDER BY`, prefix `LIKE 'abc%'`. Lookups cost O(log n) with a very high fan-out, so 3 to 4 page reads for hundreds of millions of rows.
- **Hash index:** equality only.
- **LSM tree** (Cassandra, RocksDB, LevelDB): writes go to memtable and a write-ahead log, flushed to sorted immutable SSTables, merged by compaction. Excellent writes, reads may touch several files (Bloom filters help).
- **Clustered index (InnoDB):** the table is stored in primary key order. Secondary indexes store the primary key and need a second lookup.
- **Composite index** `(a, b, c)`: usable for `a`, `a,b`, `a,b,c` (leftmost prefix rule). Put equality columns first, then the range or sort column.
- **Covering index:** contains every column the query needs, so no table access (index-only scan).
- **Cost:** every index slows writes and uses storage. Index for real queries, not for every column. Low-cardinality columns (boolean, status) rarely help alone.
- Use `EXPLAIN` / `EXPLAIN ANALYZE` to confirm. Typical killers: function on the indexed column (`WHERE DATE(created) = ...`), type mismatch, leading wildcard `LIKE '%x'`, `OR` across columns, large `OFFSET`.

## 3. ACID vs BASE

- **ACID:** Atomicity (all or nothing), Consistency (constraints hold), Isolation (concurrent transactions do not interfere beyond the chosen level), Durability (committed data survives crashes, via WAL).
- **BASE:** Basically Available, Soft state, Eventually consistent. A design stance for distributed stores that favour availability.

## 4. Isolation levels and anomalies

| Level | Dirty read | Non-repeatable read | Phantom | Notes |
|-------|-----------|---------------------|---------|-------|
| Read uncommitted | Yes | Yes | Yes | Rare |
| Read committed | No | Yes | Yes | PostgreSQL and Oracle default |
| Repeatable read | No | No | Possible (standard) | MySQL InnoDB default. InnoDB uses next-key locks, PostgreSQL uses snapshots |
| Serializable | No | No | No | Safest, most aborts or locks |

Other anomalies: **lost update** (two read-modify-write cycles overwrite each other), **write skew** (two transactions read overlapping data and write different rows, breaking an invariant such as "at least one doctor on call").

Remedies: `SELECT ... FOR UPDATE`, optimistic locking with a `version` column, atomic updates (`UPDATE stock SET qty = qty - 1 WHERE id = ? AND qty > 0`), or serializable isolation. See [JPA locking notes](05-spring-boot/interview/jpa-hibernate.md).

## 5. Replication

### Leader-follower (primary-replica)
Writes go to the leader. Followers copy the log (binlog, WAL) and serve reads.

- **Synchronous:** the leader waits for at least one follower. Durable, higher write latency, a slow follower blocks writes.
- **Asynchronous:** fast, but failover can lose recent commits, and followers lag.
- **Semi-sync:** wait for one follower, the rest async. A common compromise.

**Replication lag problems and fixes**
- *Read-your-writes:* user updates a profile and the next read hits a lagging replica. Route the user's reads to the leader for a short window, or track the log position and read from a replica that has caught up.
- *Monotonic reads:* a user sees newer data then older data from a different replica. Pin a user to one replica.

**Failover:** detect the leader failure, elect a follower with the most data, repoint clients, fence the old leader (STONITH) to avoid **split brain**.

### Multi-leader and leaderless
- **Multi-leader:** each region has a leader, conflicts must be resolved (last-write-wins, CRDTs, application merge). Used for multi-region writes and offline clients.
- **Leaderless (Dynamo style: Cassandra, DynamoDB):** the client or coordinator writes to N replicas and waits for W acks, reads from R replicas. With `W + R > N` reads overlap the latest write. Repair uses read repair, hinted handoff and anti-entropy (Merkle trees).

## 6. Partitioning and sharding

**Partitioning** splits one table inside one database (by range or hash) for manageability and pruning. **Sharding** splits data across multiple database nodes, each holding a subset.

### When to shard
Only after: index tuning, caching, read replicas, archiving cold data, vertical scale. Sharding makes joins, transactions and operations harder.

### Strategies
- **Range:** `user_id 1-1M` to shard 1, and so on. Range scans are easy, but hotspots form (new IDs hit the newest shard).
- **Hash:** `hash(key) % N` or consistent hashing. Even distribution, range queries need scatter-gather.
- **Directory / lookup:** a mapping service says which shard holds a key. Flexible, but the directory is a dependency and must be cached.
- **Geo:** by region for latency and data residency.

### Choosing a shard key
Needs high cardinality, even distribution, and should appear in most queries so they hit a single shard. For multi-tenant systems, `tenant_id` often works, but a giant tenant becomes a hot shard. Bad key: `created_at` (all writes land on one shard), `country` (skewed).

### Problems
- **Cross-shard queries and joins:** denormalise or use a search/analytics store.
- **Cross-shard transactions:** avoid, or use Saga (see [Distributed systems theory](08-system-design/distributed-systems-theory.md)).
- **Resharding:** moving data when you add nodes. Use many logical shards (for example 1,024) mapped to few physical nodes, so you move whole logical shards. Consistent hashing reduces movement.
- **Hotspots:** celebrity users, popular products. Split the hot key, add a cache, use salting.
- **Global unique IDs:** auto-increment breaks. Use Snowflake IDs (timestamp, machine id, sequence in 64 bits), UUIDv7, or ID ranges handed out per shard (ticket server).

```text
Snowflake 64-bit: [1 sign][41 bits ms timestamp][10 bits machine][12 bits sequence]
≈ 69 years of time, 1,024 machines, 4,096 IDs per ms per machine, roughly time-sortable
```

## 7. Denormalisation and read models

Normalised schemas avoid duplication but need joins. At scale, store pre-joined data for hot reads (an order row holding the product name and price at purchase time, which is also correct business behaviour). Pay with extra writes and the need to keep copies in sync. Keep a normalised source of truth.

## 8. CQRS

Command Query Responsibility Segregation separates the write model from the read model. Writes go to a normalised transactional store. Events or CDC feed one or more read-optimised views (Elasticsearch, Redis, a denormalised table). Benefits: independent scaling and shapes. Cost: eventual consistency between write and read, and more moving parts. Do not apply it to simple CRUD.

## 9. Connection pooling

Opening a DB connection is expensive and the database can handle only a limited number of active connections (PostgreSQL has a process per connection, so hundreds is a practical ceiling without a pooler such as PgBouncer). With 50 service instances and a pool of 20, that is 1,000 connections, which may overload the DB. Size pools by DB capacity divided by instances, not by app thread count. HikariCP: small pool, short `connectionTimeout`, set `maxLifetime` below the DB or proxy timeout.

## 10. Other practical points

- **Soft vs hard delete,** archival tables and TTL for old data to keep working sets small.
- **Online schema change:** add columns nullable, backfill in batches, then add constraints (tools: gh-ost, pt-online-schema-change, Flyway migrations kept backward compatible).
- **Pagination:** use keyset pagination for deep pages (`WHERE id < :last ORDER BY id DESC LIMIT 20`). See [REST API basics](07-rest-api/README.md).
- **Full-text search:** do not use `LIKE '%term%'` at scale. Use Elasticsearch fed by CDC.
- **Backups and PITR:** base backup plus WAL archive. Test restores.

---

## Interview Q&A

**Q1. How do you choose between SQL and NoSQL?**  
Start from access patterns and consistency needs. If you need multi-row transactions, joins and flexible queries, use relational. If you need very high write rates or simple key access at scale with known queries, a Dynamo-style or wide-column store fits. Many systems use both: SQL as source of truth, Redis and Elasticsearch as derived views.

**Q2. How does a B+Tree index speed up a query and what is the leftmost prefix rule?**  
It keeps keys sorted in a shallow, wide tree, so a lookup reads a few pages instead of scanning the table, and range scans follow linked leaves. A composite index `(a,b,c)` can serve filters on `a`, `a+b`, or `a+b+c`, but not `b` alone.

**Q3. What is a covering index?**  
An index that contains every column a query selects and filters on, so the engine answers from the index alone without visiting the table. It speeds up reads and adds write and storage cost.

**Q4. Explain isolation levels and the anomaly each prevents.**  
Read committed stops dirty reads. Repeatable read also stops non-repeatable reads. Serializable also stops phantoms and write skew. Higher levels cost concurrency. Pick the lowest level that protects your invariant and use explicit locks or atomic updates for hot spots.

**Q5. How do you prevent a lost update?**  
Atomic SQL (`SET qty = qty - 1 WHERE qty > 0`), pessimistic `SELECT FOR UPDATE`, or optimistic locking with a version column (`UPDATE ... WHERE id=? AND version=?`, retry if 0 rows). Pick optimistic for low contention, pessimistic for high contention.

**Q6. Sync vs async replication?**  
Sync gives durability on failover at the cost of write latency and availability if the follower is down. Async gives speed but risks losing the latest commits and serves stale reads. Semi-sync with one sync follower is a common balance.

**Q7. How do you handle replication lag for read-your-writes?**  
Route a user's reads to the leader for a few seconds after they write, or carry the commit position (LSN, GTID) and read from a replica only if it has reached that position. Keep critical reads on the leader.

**Q8. How would you shard a table and how do you pick the key?**  
Pick a high-cardinality, evenly distributed key that most queries include, such as `user_id`. Use hash or consistent hashing over many logical shards, mapped to physical nodes so resharding moves whole logical shards. Avoid timestamps and low-cardinality keys.

**Q9. What are the downsides of sharding?**  
Cross-shard joins and transactions, harder resharding, operational overhead, hotspots, and application changes. So exhaust indexing, caching, replicas and archiving first.

**Q10. How do you generate unique IDs across shards?**  
Snowflake-style IDs (timestamp, node ID, sequence), UUIDv7 for time-ordered UUIDs, or a ticket server handing out ranges. Avoid per-shard auto-increment unless you add a shard prefix. Time-ordered IDs also keep B+Tree inserts mostly sequential.

**Q11. What is write skew and how do you solve it?**  
Two transactions read the same condition, update different rows, and together break an invariant. Snapshot isolation allows it. Use serializable isolation, lock the rows that represent the invariant, or enforce it with a constraint.

**Q12. W + R > N: what does it give you?**  
In a leaderless store with N replicas, writing to W and reading from R with `W + R > N` guarantees the read set overlaps the write set, so a read sees the latest acknowledged write (absent sloppy quorums and clock problems). It is tunable consistency, not strict linearizability.

**Q13. What is CQRS and when is it overkill?**  
Separate models for writing and reading, fed through events or CDC. Useful when read and write shapes and loads differ greatly. Overkill for simple CRUD because eventual consistency and extra infrastructure add cost.

**Q14. Why can too many application instances hurt the database?**  
Each instance holds a connection pool, so total connections multiply. The DB has a connection and CPU limit. Use smaller pools, a pooler like PgBouncer, and size from DB capacity divided by instances.

**Q15. LSM tree vs B+Tree?**  
B+Tree updates pages in place: good reads, random write I/O. LSM appends to memory and a log, then merges sorted files: very high write throughput, reads and space amplified by compaction, mitigated by Bloom filters. Cassandra and RocksDB use LSM. MySQL and PostgreSQL use B+Tree.

---

## Say this in 60 seconds

"I pick the store from access patterns: relational for transactions and joins, wide-column for massive writes, Redis for hot lookups, Elasticsearch for search. I add indexes with the leftmost prefix rule and covering indexes, then read replicas for read scale, taking care of lag with read-your-writes routing. Sharding comes last, with a high-cardinality key, many logical shards and Snowflake IDs. I avoid cross-shard transactions and use sagas. I pick isolation per invariant, with atomic updates or version columns against lost updates."

**Next:** [Distributed systems theory](08-system-design/distributed-systems-theory.md)
