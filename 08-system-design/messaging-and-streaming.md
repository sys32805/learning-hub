# Messaging and streaming

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Distributed systems theory](08-system-design/distributed-systems-theory.md) · [Microservices](08-system-design/microservices-architecture.md) · [Notification system](08-system-design/case-notification-system.md)

---

## 1. Why use a message broker

- **Decoupling:** producer does not know consumers.
- **Buffering:** absorbs bursts so slow consumers do not drop requests (load levelling).
- **Async work:** email, PDF generation, thumbnails, after the user already got a response.
- **Fan-out:** one event, many independent consumers (search indexing, analytics, notifications).
- **Resilience:** consumers can be down and catch up later.

Cost: eventual consistency, harder debugging, duplicate and out-of-order delivery, operational overhead. Do not put a queue in front of a call whose result the user needs immediately.

## 2. Queue vs pub/sub vs log

- **Queue (point to point):** each message goes to one consumer among competing workers, then it is deleted (RabbitMQ classic queues, SQS). Good for task distribution.
- **Pub/sub:** each subscriber gets its own copy (RabbitMQ fanout/topic exchange, SNS, Redis pub/sub which is fire and forget with no persistence).
- **Distributed log (Kafka):** messages are appended to a durable partitioned log and kept for a retention period. Consumers track their own offset, so many independent groups can read, and replay is possible.

## 3. Kafka internals

```text
Topic "orders" (3 partitions, replication factor 3)
 P0: [0][1][2][3][4] ...  leader on broker1, followers broker2, broker3
 P1: [0][1][2] ...         leader on broker2
 P2: [0][1][2][3] ...      leader on broker3
Consumer group "billing": C1←P0, C2←P1, C3←P2
Consumer group "search":  C1←P0,P1,P2   (independent offsets)
```

- **Topic** is split into **partitions**. A partition is an ordered, immutable, append-only log. Each record has an **offset**.
- **Ordering is guaranteed only within a partition.** Choose the key so related events share a partition (`orderId`). Records with the same key go to the same partition (via `hash(key) % partitions`).
- **Consumer group:** partitions are divided among members of a group, so each partition is read by at most one consumer in the group. Parallelism is capped by the partition count. More consumers than partitions leaves some idle.
- **Offsets** are committed per group per partition (stored in `__consumer_offsets`). Commit after processing to get at-least-once.
- **Replication:** each partition has a leader and followers. **ISR** (in-sync replicas) are those caught up with the leader. A write is committed when all ISR have it.
- **Producer `acks`:** `0` (no wait, can lose), `1` (leader only, loses if leader dies before replication), `all` (all ISR). Pair `acks=all` with `min.insync.replicas=2` and replication factor 3 for durability, and `enable.idempotence=true` to avoid duplicates from producer retries.
- **Retention:** by time or size (`retention.ms`, default 7 days). Not deleted on consume.
- **Log compaction:** keeps only the latest record per key. Used for changelog or state topics (the "current value" table).
- **Why fast:** sequential disk writes, OS page cache, batching, zero-copy `sendfile` to consumers, compression.
- **Rebalancing:** when consumers join or leave, partitions are reassigned. Eager rebalance stops the whole group, cooperative incremental rebalance (`CooperativeStickyAssignor`) moves only what is needed. Slow processing beyond `max.poll.interval.ms` triggers a rebalance, a common production bug.
- **Controller:** KRaft mode (Raft inside Kafka) replaces ZooKeeper in modern versions.

### Partition count
Throughput scale and consumer parallelism need more partitions, but each adds file handles, replication overhead and longer recovery. Start from target throughput divided by per-partition throughput, plan for growth, since the count can be increased but this changes key to partition mapping and breaks per-key ordering for existing keys.

## 4. Delivery semantics

| Semantics | How |
|-----------|-----|
| At most once | Commit offset before processing. Crash loses messages |
| At least once | Commit after processing. Crash causes redelivery, so process idempotently |
| Exactly once (Kafka) | Idempotent producer plus transactions (`transactional.id`), consumers with `isolation.level=read_committed`. Applies within Kafka read-process-write; external side effects still need idempotency |

## 5. Spring Kafka example

```java
@Configuration
class KafkaConfig {
    @Bean
    DefaultErrorHandler errorHandler(KafkaTemplate<Object, Object> template) {
        var recoverer = new DeadLetterPublishingRecoverer(template);          // → orders.DLT
        return new DefaultErrorHandler(recoverer, new ExponentialBackOff(500, 2.0)); // retry then DLT
    }
}

@Component
class OrderListener {
    private final ProcessedRepo processed;
    private final BillingService billing;

    @KafkaListener(topics = "orders", groupId = "billing", concurrency = "3")
    @Transactional
    public void onOrder(ConsumerRecord<String, OrderCreated> rec) {
        String id = rec.value().eventId();
        if (!processed.markIfNew(id)) return;       // unique constraint → idempotent consumer
        billing.charge(rec.value());
    }
}

@Service
class OrderPublisher {
    private final KafkaTemplate<String, OrderCreated> kafka;
    void publish(OrderCreated e) { kafka.send("orders", e.orderId(), e); }   // key = orderId
}
```

Notes: set `enable.auto.commit=false` and use Spring's ack mode (default `BATCH` commits after the batch is processed), set `max.poll.records` and `max.poll.interval.ms` to match processing time, use `ErrorHandlingDeserializer` so one poison message does not block the partition.

## 6. RabbitMQ and others

- **RabbitMQ:** broker with exchanges (direct, topic, fanout, headers) routing to queues. Smart broker, push to consumers with prefetch, per-message ack, TTL, priority queues, dead-letter exchanges. Good for task queues and complex routing. Throughput is lower than Kafka and messages are removed after ack, so no replay.
- **SQS/SNS:** managed queue and pub/sub. SQS standard is at-least-once with best-effort order, FIFO queues give order per message group and dedup.
- **Pulsar:** log with separate storage layer (BookKeeper), multi-tenant.

| | Kafka | RabbitMQ |
|---|-------|----------|
| Model | Durable partitioned log, consumers pull | Queues, broker pushes |
| Replay | Yes (offset reset) | No (after ack) |
| Ordering | Per partition | Per queue (single consumer) |
| Throughput | Very high (often hundreds of thousands of msgs/s per cluster) | Lower (tens of thousands of msgs/s per queue) |
| Routing | Topics and keys, simple | Rich exchange routing |
| Best for | Event streaming, logs, CDC, analytics | Job queues, RPC, flexible routing |

## 7. Retries, DLQ and poison messages

- **Retry with backoff and jitter** for transient errors (network, lock timeouts). Do not retry validation errors.
- **Non-blocking retry topics:** send failures to `orders.retry.1m`, `orders.retry.10m`, so one bad message does not stall the partition (Spring Kafka `@RetryableTopic`).
- **Dead-letter queue (DLQ):** after N attempts, move the message to a DLQ with error metadata. Alert on DLQ size, have a replay tool.
- **Poison message:** one message that always fails and blocks an ordered partition. Detect with attempt counts and divert to DLQ.

## 8. Backpressure

If consumers cannot keep up, lag grows. Options: scale consumers (up to partition count), increase partitions, optimise handlers, batch writes to the DB, rate-limit producers, drop or sample low-value events, and alert on **consumer lag** (`records-lag-max`). In reactive code, use bounded buffers and demand signalling (Reactor `onBackpressureBuffer`). With HTTP, shed load with `429` and `Retry-After`.

## 9. Ordering and idempotent consumers

- Use the entity ID as the key to preserve per-entity order.
- Processing in parallel inside one partition breaks order. If you must parallelise, partition work by key again inside the consumer.
- Design events so consumers tolerate **duplicates and reordering**: include `eventId`, `version` or `occurredAt`, and apply "only if newer" updates.

## 10. Event patterns

- **Event notification:** thin event "OrderCreated(id)", consumers call back for details.
- **Event-carried state transfer:** fat event includes the data, so consumers keep local copies and avoid calls.
- **Event sourcing:** state is the sequence of events. Rebuild by replaying. Powerful audit and temporal queries, but versioning of events and snapshots add complexity.
- **CDC (change data capture):** Debezium reads the DB log and emits row changes to Kafka. Powers the outbox relay, search indexing and cache invalidation without dual writes.

## 11. Stream processing

Kafka Streams and Flink do stateful operations on streams: windows (tumbling, sliding, session), joins, aggregations, with state stores backed by changelog topics. Use for real-time counts, fraud signals and enrichment. Concepts to know: event time vs processing time, watermarks for late data.

---

## Interview Q&A

**Q1. Why does Kafka scale so well?**  
Partitioned append-only logs give parallelism, sequential disk I/O and page cache make writes and reads fast, batching and compression cut overhead, and consumers pull at their own pace. Capacity grows by adding partitions and brokers.

**Q2. How does Kafka guarantee ordering?**  
Only within a partition. Choose a key like `orderId` so related events land in one partition. Global ordering needs a single partition, which limits throughput.

**Q3. What is a consumer group?**  
A set of consumers sharing a group id. Each partition goes to one member, so work is divided. Different groups each get all messages independently. Max parallelism equals partition count.

**Q4. What happens when a consumer joins or crashes?**  
The group coordinator triggers a rebalance and reassigns partitions. Uncommitted work is reprocessed by the new owner (so processing must be idempotent). Long processing that exceeds `max.poll.interval.ms` is seen as a crash and also causes a rebalance.

**Q5. Which producer settings give durability?**  
`acks=all`, `min.insync.replicas=2`, replication factor 3, `enable.idempotence=true`, and `unclean.leader.election.enable=false`. This tolerates one broker failure without losing acknowledged data.

**Q6. How do you achieve exactly-once processing?**  
Within Kafka: idempotent producer plus transactions and `read_committed` consumers. With external systems: at-least-once delivery plus an idempotent consumer, for example an inbox table with a unique message ID in the same transaction as the side effect.

**Q7. Kafka vs RabbitMQ: how do you choose?**  
Kafka for high throughput event streams, replay, multiple independent consumers, CDC and analytics. RabbitMQ for task queues with per-message acknowledgements, priorities, delayed messages and flexible routing. Kafka retains messages, RabbitMQ removes them after ack.

**Q8. What is log compaction?**  
A retention mode that keeps the most recent record for each key and removes older ones, so the topic is a durable snapshot of latest state. Tombstones (null values) delete keys. Used for changelogs and configuration topics.

**Q9. What is consumer lag and how do you react to it?**  
Lag is the difference between the log end offset and the committed offset. Rising lag means consumers are too slow. Check handler latency and downstream DB, add consumers up to the partition count, add partitions, batch, or reduce work per message. Alert on it.

**Q10. How do you handle a poison message?**  
Catch deserialisation errors with `ErrorHandlingDeserializer`, limit retries with backoff, then publish to a DLQ with the error and original metadata and continue. Alert and provide a replay path after fixing.

**Q11. How would you increase partitions safely?**  
Adding partitions changes `hash(key) % N`, so the same key can go to a different partition, breaking per-key ordering during the transition. Drain the topic first or accept a short ordering gap. Better, plan the partition count with growth in mind.

**Q12. What is the dual-write problem and how does the outbox help?**  
Writing to the DB and publishing to Kafka separately can leave them inconsistent when one fails. The outbox writes the event in the same DB transaction, and a relay or CDC publishes it afterwards. Delivery is at-least-once, so consumers deduplicate.

**Q13. Event notification vs event-carried state transfer?**  
Notification sends minimal data and consumers call back, which keeps events small and data fresh but adds coupling and calls. State transfer includes needed data so consumers are autonomous and fast, but events are larger and consumers hold copies that can drift.

**Q14. How do you do delayed or scheduled messages?**  
RabbitMQ with a delayed-message plugin or TTL plus dead-letter queue, SQS delay seconds, Kafka via retry topics with time buckets, or a scheduler (a DB table polled with `FOR UPDATE SKIP LOCKED`, or Redis sorted set by timestamp) that publishes when due.

**Q15. How do you size a Kafka topic?**  
Take target throughput and divide by measured per-partition throughput (for producers and consumers, whichever is lower), then take the maximum consumer parallelism you need, and round up with headroom. Avoid thousands of partitions per broker without testing.

---

## Say this in 60 seconds

"I use a broker to decouple, absorb bursts and fan out. Kafka is a partitioned replicated log: order holds within a partition, parallelism is capped by partitions per consumer group, and offsets let me replay. For durability I use acks=all, min ISR 2 and idempotent producers. Delivery is at-least-once, so consumers are idempotent through an inbox table. Failures go through backoff retries to a DLQ so a poison message does not block a partition. I publish events reliably with the outbox pattern and watch consumer lag."

**Next:** [Microservices architecture](08-system-design/microservices-architecture.md)
