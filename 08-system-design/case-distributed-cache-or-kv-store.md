# Case study: distributed key-value store / cache

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Distributed systems theory](08-system-design/distributed-systems-theory.md) · [Databases and scaling](08-system-design/databases-and-scaling.md) · [Caching](08-system-design/caching.md) · [Load balancing](08-system-design/load-balancing-and-networking.md)

---

## 1. Requirements

Two variants come up. State which one you are building and ask the interviewer.

- **Distributed cache (Redis/Memcached-like):** in-memory, very low latency, data can be lost, eviction policies.
- **Durable key-value store (DynamoDB/Cassandra/Riak-like):** persistent, replicated, tunable consistency, scales horizontally.

This page designs a **Dynamo-style durable KV store** and notes the cache differences.

**Functional**
- `put(key, value)`, `get(key)`, `delete(key)`. Values up to about 1 MB (typically a few KB).
- Optional: TTL, conditional writes (compare and set).

**Non-functional**
- Scale to hundreds of nodes and petabytes of data, with automatic data distribution.
- High availability: writes succeed during node failures and network partitions (AP, tunable).
- Low latency: single-digit ms p99.
- Tunable consistency per request (eventual to quorum).
- Incremental scalability: add nodes with minimal data movement.
- No single point of failure, decentralised, symmetric nodes.

## 2. Estimation

```text
100 TB of data, replication factor 3 → 300 TB raw
Node holds 4 TB usable → ~75 nodes (plus headroom, say 100)
Traffic: 1 M ops/s (80% reads) → 10k ops/s per node on 100 nodes (comfortable for SSD-backed nodes with caching)
Value size avg 2 KB → 2 GB/s cluster read throughput
```

## 3. Single-node building blocks

For the durable store, each node uses an **LSM tree**:

1. Write: append to a **commit log** (WAL, sequential, durable), then update an in-memory **memtable**.
2. When the memtable is full, flush it to an immutable sorted file (**SSTable**) on disk.
3. Read: check the memtable, then SSTables newest to oldest. A **Bloom filter** per SSTable skips files that cannot contain the key. An index and block cache speed lookups.
4. **Compaction** merges SSTables, removes overwritten values and tombstones, bounding read amplification.

Cache variant: a hash table in memory with an eviction policy (LRU/LFU), no disk or only snapshots.

## 4. Partitioning with consistent hashing

Keys map to positions on a hash ring. Each node owns several **virtual nodes** (tokens). A key is stored on the first node clockwise from `hash(key)`, plus the next N-1 distinct physical nodes (the **preference list**), where N is the replication factor.

```text
        hash ring (0 .. 2^128)
   vnodes of A, B, C, D interleaved around the ring
   key K → first vnode clockwise (say B) → replicas on B, then next distinct nodes C and D   (N=3)
```

Benefits: adding or removing a node moves only the neighbouring ranges (about 1/N of the data), virtual nodes balance load and let stronger machines take more tokens, no central coordinator is required to find data.

Each client or coordinator needs the ring map. Distribute it with **gossip** (see below), and let any node act as coordinator for a request, forwarding it to the right replicas. Smart clients cache the ring and talk to the replica directly, saving a hop.

## 5. Replication and tunable consistency

- Each key is replicated on N nodes (N=3 typical), ideally in different racks and availability zones.
- A write goes to the coordinator, which sends it to all N replicas and waits for **W** acks. A read asks **R** replicas and returns the freshest version.
- **`W + R > N`** gives overlap, so a read sees the latest acknowledged write. Common settings for N=3:
  - `W=2, R=2`: quorum, balanced.
  - `W=1, R=1`: fastest and weakest (eventual).
  - `W=3, R=1`: slow writes, fast reads.
  - `R=1, W=N`: reads cheap, writes need every replica.
- Offer per-request consistency levels (ONE, QUORUM, ALL, LOCAL_QUORUM for multi-DC).

## 6. Handling failures

- **Failure detection:** nodes gossip heartbeat counters with random peers. A node unseen for a threshold is suspected (phi-accrual detector). No central monitor is needed.
- **Temporary failure, sloppy quorum and hinted handoff:** if a replica is down, the write goes to another healthy node (next on the ring) with a **hint** noting the intended owner. When the owner returns, the hint is replayed. This keeps writes available at the price of weaker guarantees.
- **Permanent failure, anti-entropy:** compare replicas using **Merkle trees** (a hash tree over key ranges). Differing subtrees show exactly which ranges to sync, so repair transfers only the differences.
- **Read repair:** on a quorum read, if replicas disagree, the coordinator returns the newest and updates stale replicas in the background.
- **Datacentre failure:** replicas spread across data centres, with `LOCAL_QUORUM` to avoid cross-region latency for normal operations.

## 7. Conflict resolution and versioning

Concurrent writes to the same key on different replicas during a partition create conflicts.

- **Last write wins (LWW)** by timestamp: simple, but clock skew can silently drop a write. Cassandra uses it per cell.
- **Vector clocks:** each version carries a vector of `(node, counter)`. If one vector dominates another, the older is discarded. If neither dominates, they are concurrent and both are kept as **siblings**, returned to the client to merge (the shopping cart example).
- **CRDTs:** data types that merge automatically (counters, sets, registers).
- **Conditional writes** (compare and set via a version number, or lightweight transactions using Paxos in Cassandra) when you need atomic read-modify-write on a key.

Vector clocks can grow, so truncate old entries (with a small risk of falsely concurrent siblings).

## 8. Request flow

```text
 Client → any node (coordinator) or smart client picks a replica
 PUT:
   1. coordinator hashes key → preference list [R1, R2, R3]
   2. sends the write (with version/timestamp) to all three
   3. waits for W acks (e.g. 2) → returns OK; the slow replica catches up later
   4. a down replica → hinted handoff to the next healthy node
 GET:
   1. asks R replicas (e.g. 2), compares versions
   2. returns the newest (or siblings), triggers read repair on stale replicas
```

## 9. Membership changes

- **Adding a node:** it takes some tokens, streams the data for those ranges from current owners, then starts serving. Bootstrapping runs in the background, throttled.
- **Removing or replacing a node:** its ranges are streamed to the new owners (or rebuilt from replicas).
- Gossip spreads the new ring state in O(log N) rounds. Seed nodes help new nodes to join.

## 10. Cache variant: differences

| Aspect | Distributed cache | Durable KV store |
|--------|-------------------|------------------|
| Durability | Optional (RDB/AOF) | Required (WAL, replication) |
| Eviction | LRU/LFU/TTL core feature | Rare, TTL optional |
| Consistency | Often a single primary per shard, async replicas | Tunable quorum |
| Sharding | Client-side consistent hashing or hash slots (Redis Cluster 16,384 slots) | Ring with vnodes |
| Failure | Replica promotion, data loss acceptable | Hinted handoff, repair |

For a cache, add: memory allocator and slab management (Memcached slabs avoid fragmentation), eviction implemented with a hash map plus doubly linked list (O(1) LRU) or approximated LRU with sampling (Redis samples a few keys), and protection against stampedes and hot keys ([caching](08-system-design/caching.md)).

## 11. Trade-offs

| Decision | Trade-off |
|----------|-----------|
| AP with sloppy quorum | Always writable vs stale reads and conflicts |
| Quorum `W+R>N` | Stronger reads vs higher latency and lower availability |
| LWW | Simple vs possible lost updates |
| Vector clocks | Correct conflicts vs client complexity and growth |
| LSM tree | Fast writes vs read and space amplification |
| Many vnodes | Better balance vs bigger metadata and slower repair |

## 12. Follow-up questions

- How do you handle a hot key? (Replicate reads to more nodes, client-side caching, split the key, or detect hot partitions and rebalance.)
- How do you support range scans? (Hash partitioning does not. Use range partitioning or secondary index structures, or composite keys with a partition key plus a sorted clustering key as in Cassandra and DynamoDB.)
- How would you implement TTL? (Store an expiry timestamp with the value, check on read, and remove during compaction.)
- How do you give strong consistency for some keys? (Use Raft or Paxos groups per partition as in Spanner and etcd, trading latency and availability.)

---

## Interview Q&A

**Q1. Why consistent hashing for data placement?**  
Adding or removing a node moves only a small fraction of keys (about 1/N), so scaling is incremental. Virtual nodes smooth the distribution and handle heterogeneous hardware.

**Q2. Explain N, W and R.**  
N is the number of replicas, W is how many must acknowledge a write, R is how many are consulted for a read. If `W + R > N`, the sets overlap and reads see the latest acknowledged write. Lower W or R favours latency and availability.

**Q3. What is hinted handoff?**  
When a replica is unreachable, another node temporarily accepts the write with a hint naming the intended owner and forwards it when the owner recovers. It keeps writes available, but it is a sloppy quorum, so reads may be stale until delivery.

**Q4. How are replicas repaired?**  
Read repair fixes stale replicas discovered during reads. Anti-entropy with Merkle trees compares ranges between replicas and transfers only the differences. Hinted handoff covers short outages.

**Q5. How do you detect node failures without a central server?**  
Gossip: each node periodically shares heartbeat state with random peers. A node whose counter does not advance is suspected using an accrual failure detector, and the information spreads to everyone quickly.

**Q6. LWW vs vector clocks?**  
LWW is simple and always yields one value, but depends on synchronised clocks and can lose concurrent writes. Vector clocks detect true concurrency and keep siblings for the application to merge, at the cost of complexity.

**Q7. Why an LSM tree for this store?**  
Writes are sequential appends to a log and memory, which gives very high write throughput. Reads are served using Bloom filters, caches and compaction. A B-tree would incur random writes.

**Q8. How do you rebalance when adding a node?**  
The new node claims tokens, streams the relevant key ranges from existing owners, and takes over once it has the data. Only neighbouring ranges move, and streaming is throttled to protect live traffic.

**Q9. How do you make the store multi-datacentre?**  
Place replicas across data centres, use local quorums for normal traffic, replicate across data centres asynchronously or with cross-DC quorums for stronger guarantees, and route clients to the nearest DC.

**Q10. How is this different from Redis Cluster?**  
Redis Cluster uses 16,384 fixed hash slots assigned to primaries with replicas, asynchronous replication and failover by promotion, so acknowledged writes can be lost on failover. A Dynamo-style store uses quorum replication across symmetric nodes with tunable consistency and repair.

---

## Say this in 60 seconds

"I partition with consistent hashing and virtual nodes, replicate each key to N nodes in different racks, and let the client choose W and R, with `W + R > N` for quorum reads. Each node is an LSM tree: commit log, memtable, SSTables, Bloom filters, compaction. Failures are detected by gossip, short outages are covered with hinted handoff, and divergence is fixed by read repair and Merkle-tree anti-entropy. Concurrent writes are resolved with vector clocks or last-write-wins, and scaling means adding nodes that take over a few token ranges."

**Next:** [Case: ride hailing and booking](08-system-design/case-ride-hailing-or-booking.md)
