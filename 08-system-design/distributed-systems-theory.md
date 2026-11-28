# Distributed systems theory

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Databases and scaling](08-system-design/databases-and-scaling.md) · [Messaging and streaming](08-system-design/messaging-and-streaming.md) · [Microservices](08-system-design/microservices-architecture.md)

---

## 1. Why distributed systems are hard

Networks drop, delay, duplicate and reorder messages. Nodes crash and restart. Clocks differ. You cannot tell a slow node from a dead one. Every design decision answers: "what happens when this call times out?" A timeout tells you nothing about whether the other side processed the request.

## 2. CAP theorem

During a **network partition** you must choose between:

- **Consistency (C):** every read sees the latest write (linearizability).
- **Availability (A):** every request to a non-failing node gets a non-error response.

Partition tolerance (P) is not optional in a distributed system, because partitions happen. So the real choice is CP or AP **when a partition occurs**. When there is no partition you can have both.

- **CP** examples: ZooKeeper, etcd, HBase, MongoDB with majority writes. A minority side refuses requests.
- **AP** examples: Cassandra, DynamoDB (default), Riak. Both sides keep serving and reconcile later.

Common mistakes: treating "C" in CAP as the "C" in ACID (different things), and saying a system "is CA".

## 3. PACELC

Extends CAP: if there is a **P**artition, choose **A** or **C**; **E**lse (normal operation), choose **L**atency or **C**onsistency.

- Dynamo and Cassandra: PA/EL. Fast and available, eventually consistent.
- Traditional relational with sync replication: PC/EC.
- MongoDB (default): PA/EC in some configurations. Spanner: PC/EC, pays latency for strong consistency with TrueTime.

The useful insight: even without failures, consistency costs latency (extra round trips to replicas).

## 4. Consistency models (strong to weak)

- **Linearizable (strong):** operations appear to occur atomically in real-time order. Costs coordination.
- **Sequential:** all see the same order, not necessarily real-time order.
- **Causal:** causally related operations are seen in order everywhere. Unrelated ones may differ.
- **Read-your-writes, monotonic reads, monotonic writes:** session guarantees.
- **Eventual:** replicas converge if writes stop. Say how long "eventually" is in practice (milliseconds to seconds).

Choose per feature: a bank balance needs strong, a like counter or a feed can be eventual.

## 5. Consensus: Paxos and Raft

Consensus lets a group of nodes agree on a value (or a log order) despite failures, as long as a **majority (quorum)** is alive. A cluster of `2f + 1` nodes tolerates `f` failures: 3 nodes tolerate 1, 5 tolerate 2.

**Raft** (understandable version):
1. Nodes are follower, candidate or leader. Time is split into **terms**.
2. A follower that hears no heartbeat becomes a candidate, increments the term and requests votes. A majority makes it leader.
3. The leader appends client commands to its log and replicates to followers. An entry is **committed** once a majority stored it. Then it is applied.
4. If the leader dies, a new election happens. The candidate with the most up-to-date log wins.

Used in etcd, Consul, Kafka KRaft, CockroachDB. **Paxos** is the older equivalent, harder to implement (Multi-Paxos in Spanner, Chubby). In interviews, explain Raft at this level and say "I would use etcd or ZooKeeper rather than implement it".

## 6. Leader election

Needed when exactly one node must do a job (a scheduler, a partition owner). Options: use a consensus service (ZooKeeper ephemeral nodes, etcd leases), use a DB row lock with a lease, or `ShedLock` / Spring Integration locks for scheduled tasks. Always use a lease with expiry so a dead leader is replaced, and handle the case that an old leader still thinks it is leader (see fencing tokens below).

## 7. Quorums

With N replicas, write to W and read from R. `W + R > N` makes read and write sets overlap. `N=3, W=2, R=2` tolerates one failure and still reads the newest value. `W=1, R=N` favours fast writes. `W=N, R=1` favours fast reads. Sloppy quorums and hinted handoff improve availability but weaken the guarantee.

## 8. Clocks, ordering and vector clocks

- Physical clocks drift. NTP gives milliseconds of error, so "last write wins" by timestamp can silently drop data.
- **Lamport clock:** a counter incremented on each event and updated to `max(local, received) + 1`. Gives a consistent ordering that respects causality, but cannot detect concurrency.
- **Vector clock:** one counter per node. Compare vectors to tell "A happened before B" from "A and B are concurrent". Dynamo-style stores keep siblings and let the client or a merge function resolve.
- **Hybrid logical clocks (HLC)** combine physical time and a logical counter (CockroachDB).
- **CRDTs:** data types (counters, sets) designed so concurrent updates merge deterministically without coordination.

## 9. Gossip and failure detection

Nodes periodically exchange state with random peers, so information spreads in O(log N) rounds with no central point. Used for membership and failure detection (Cassandra, Consul via SWIM). A **phi-accrual** detector outputs a suspicion level rather than a binary alive/dead, which adapts to network conditions.

## 10. Idempotency and delivery semantics

- **At most once:** send and forget. May lose.
- **At least once:** retry until acknowledged. May duplicate.
- **Exactly once:** an end-to-end illusion. Achieved as **at-least-once delivery plus idempotent processing** (deduplicate by a unique key), or within a closed system by transactions (Kafka transactions with consumers reading committed data and writing offsets with outputs).

An **idempotent operation** gives the same result when applied more than once. `PUT` and `DELETE` are idempotent by definition. `POST /payments` is not, so clients send an `Idempotency-Key` and the server stores the key and result (see [REST API basics](07-rest-api/README.md)).

```java
@Transactional
public PaymentResult pay(String idemKey, PaymentRequest req) {
    var existing = keyRepo.findById(idemKey);
    if (existing.isPresent()) return existing.get().result();   // replay stored result
    var result = gateway.charge(req);
    keyRepo.save(new IdemRecord(idemKey, result));               // unique constraint on key
    return result;
}
```

A unique constraint on the key protects against two concurrent requests with the same key.

## 11. Distributed locks

Use only when you cannot avoid mutual exclusion across nodes. Prefer a design that avoids locks (partition by key so one owner handles it, optimistic updates, idempotency).

**Redis lock:** `SET lock:order:42 <uuid> NX PX 30000`, release with a Lua script that deletes only if the value matches your uuid. Problem: if the client pauses (GC, network) past the lease, another client takes the lock, and both think they hold it. Redlock (multiple independent Redis nodes) is debated, and critics (Martin Kleppmann) argue it is unsafe for correctness-critical use because of clock and pause assumptions.

**Fencing tokens:** the lock service returns a monotonically increasing token with each grant. The protected resource (DB, storage) rejects requests with a token lower than the highest it has seen. This makes correctness independent of timing. ZooKeeper (zxid, sequential nodes) and etcd (revision) can provide such tokens.

Use a distributed lock for efficiency (avoid duplicate work) with Redis. For correctness use a DB constraint, a conditional write, or a consensus-backed lock with fencing.

## 12. Distributed transactions: 2PC vs Saga

### Two-phase commit (2PC)
1. **Prepare:** coordinator asks all participants to prepare (acquire locks, durably log). Each votes yes or no.
2. **Commit/abort:** if all yes, coordinator tells everyone to commit.

Problems: the coordinator is a single point of failure, participants hold locks while waiting (blocking), poor availability and latency, and many NoSQL stores and message brokers do not support it. XA exists in Java (JTA) but is rarely used in microservices.

### Saga
A sequence of **local transactions**, each with a **compensating action** if a later step fails. No global lock. Eventually consistent, so intermediate states are visible.

- **Choreography:** services react to events (OrderCreated → PaymentCompleted → InventoryReserved). Loose coupling, but the flow is implicit and hard to follow with many steps.
- **Orchestration:** a central orchestrator (Temporal, Camunda, a Spring state machine) tells each service what to do. Explicit flow, easy to monitor, orchestrator can be a coupling point.

Compensations must be **idempotent** and retriable. Some steps cannot be undone (email sent), so order steps with irreversible ones last, or use "pending" states.

Example, order flow:

```text
1. Order service: create order (PENDING)
2. Payment service: charge        ── fail → cancel order
3. Inventory service: reserve     ── fail → refund payment, cancel order
4. Shipping service: schedule     ── fail → release stock, refund, cancel order
5. Order service: mark CONFIRMED
```

### Transactional outbox
Dual-write problem: updating the DB and publishing to Kafka are two operations, so one can succeed and the other fail. Fix: write the business row and an **outbox** row in **one local DB transaction**. A separate relay (a poller or CDC with Debezium) reads the outbox table and publishes to the broker, marking rows as sent. Delivery is at-least-once, so consumers must be idempotent. The mirror pattern is the **inbox** table for deduplicating consumed messages.

```sql
CREATE TABLE outbox (
  id BIGINT PRIMARY KEY, aggregate_id VARCHAR(64), type VARCHAR(64),
  payload JSON, created_at TIMESTAMP, published BOOLEAN DEFAULT FALSE
);
-- In one transaction: INSERT INTO orders ...; INSERT INTO outbox ...;
```

---

## Interview Q&A

**Q1. Explain CAP in practice.**  
When the network partitions, a system must either refuse some requests to stay consistent (CP) or keep answering and risk stale or conflicting data (AP). Without a partition you can have both. Choose per use case: payments lean CP, social feeds lean AP.

**Q2. What does PACELC add?**  
Even without partitions there is a trade-off between latency and consistency, because stronger consistency needs more coordination. It describes real systems better: Cassandra is PA/EL, Spanner is PC/EC.

**Q3. Is Kafka CP or AP?**  
It depends on configuration. With `acks=all`, `min.insync.replicas=2` and `unclean.leader.election.enable=false`, a partition stops accepting writes when too few replicas are in sync (CP-like). With relaxed settings it favours availability.

**Q4. How does Raft elect a leader and avoid split brain?**  
A follower that misses heartbeats becomes a candidate for a new term and needs a majority of votes. Only one candidate can get a majority per term, so at most one leader exists per term. Stale leaders step down when they see a higher term, and they cannot commit without a majority.

**Q5. Why 3 or 5 nodes for a consensus cluster and not 4?**  
Quorum is a majority. 4 nodes need 3 for quorum, so they tolerate only 1 failure, the same as 3 nodes, with more cost. Odd numbers give the best fault tolerance per node.

**Q6. Why is "exactly once" often called a myth?**  
Over an unreliable network, a sender cannot know if a message was processed, so it must retry, which gives duplicates. You get the effect of exactly-once by at-least-once delivery with idempotent consumers, or transactional writes of results and offsets together.

**Q7. How do you design an idempotent payment API?**  
Client sends an `Idempotency-Key`. The server stores key, request hash and response under a unique constraint. A repeat with the same key returns the stored response. A repeat with the same key and a different payload gets `422`. Handle an in-flight duplicate by locking or returning `409`.

**Q8. Why can a Redis lock fail, and how do fencing tokens help?**  
A client can pause (GC, network) beyond the lock lease and still act, after another client has taken the lock. A fencing token increases with each grant and the storage rejects writes carrying an older token, so correctness no longer relies on timing.

**Q9. 2PC vs Saga?**  
2PC gives atomic commit with locks and a coordinator, blocking if the coordinator fails, and is unsupported by many stores. Saga uses local transactions with compensations, scales and stays available, but offers eventual consistency and needs idempotent compensations. Microservices normally use Saga.

**Q10. Choreography vs orchestration?**  
Choreography: services react to each other's events, so coupling is low but the overall flow is hard to see and debug. Orchestration: a coordinator drives the steps, giving visibility and simpler error handling, with a central component to maintain.

**Q11. What problem does the outbox pattern solve?**  
The dual write: DB update and message publish cannot be atomic. Writing the event to an outbox table in the same transaction and publishing it from there (poller or CDC) means the event is published if and only if the transaction committed.

**Q12. How do you make a consumer idempotent?**  
Store processed message IDs (inbox table with a unique key) in the same transaction as the side effect, or make the operation naturally idempotent (upsert, set-to-value, conditional update with version). Check before acting, and rely on the unique constraint for concurrent duplicates.

**Q13. What is a vector clock and why use it over timestamps?**  
A per-node counter vector that detects whether two updates are causally ordered or concurrent. Timestamps rely on synchronised clocks and silently drop one of two concurrent writes with last-write-wins.

**Q14. What is eventual consistency and how do you make it acceptable to users?**  
Replicas converge after updates stop. Make it tolerable with read-your-writes for the writer (read from the leader or from a cache updated on write), optimistic UI updates, and showing "processing" states for sagas.

**Q15. How would you elect a single scheduler instance among many app pods?**  
Use a lease-based lock: ShedLock with a DB or Redis, a Kubernetes lease, or etcd/ZooKeeper election. Keep the lease short, renew it with a heartbeat, and make the job idempotent in case two run briefly.

---

## Say this in 60 seconds

"CAP says that during a partition I pick consistency or availability, and PACELC adds that in normal operation I trade latency against consistency. I match the model to the feature: strong for money, eventual for feeds. Consensus with Raft needs a majority and elects one leader per term. I do not trust timestamps or Redis locks for correctness, and use fencing tokens or DB constraints instead. Exactly-once is at-least-once plus idempotency. For cross-service workflows I use sagas with idempotent compensations, and the outbox pattern so the DB write and the event publish cannot diverge."

**Next:** [Messaging and streaming](08-system-design/messaging-and-streaming.md)
