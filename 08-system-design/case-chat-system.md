# Case study: chat system (WhatsApp style)

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Load balancing and networking](08-system-design/load-balancing-and-networking.md) · [Messaging](08-system-design/messaging-and-streaming.md) · [Databases](08-system-design/databases-and-scaling.md)

---

## 1. Requirements

**Functional**
- 1:1 chat and group chat (up to 500 members).
- Send and receive text in real time. Optional: images and files.
- Delivery states: sent, delivered, read.
- Online/offline presence and last seen.
- Message history across devices. Offline users get messages when they reconnect (and push notification).

**Non-functional**
- Low latency (under 200 ms delivery when both online).
- Messages must not be lost, and must be ordered within a conversation.
- High availability. Scale to 500 million DAU.
- End-to-end encryption is out of scope for the first pass (mention Signal protocol).

## 2. Estimation

```text
DAU = 500 M, 40 messages sent per user per day → 20 B messages/day
Average = 20 B / 86,400 ≈ 230,000 msg/s; peak ≈ 700,000 msg/s
Message size ~100 B text (+ metadata ~ 200 B stored)
Storage/day = 20 B * 200 B = 4 TB/day → 1.5 PB/year (before replication)
Concurrent connections: assume 20% online at once = 100 M WebSockets
At 50,000 connections per server (tuned) → 2,000 chat servers
```

Conclusions: connection handling and storage write throughput dominate. Need a write-optimised store (Cassandra, HBase, ScyllaDB), and a way to route a message to whichever server holds the recipient's socket.

## 3. API and protocol

Clients keep a **WebSocket** connection to a chat gateway. HTTP is used for non-real-time operations (login, group management, media upload, history).

```text
WS frame (client → server):
{ "type":"SEND", "clientMsgId":"c-91f", "conversationId":"cv-12", "text":"hi", "ts":1735689600000 }

WS frame (server → client):
{ "type":"MSG", "msgId":"m-77231", "conversationId":"cv-12", "from":"u1", "text":"hi", "seq":412 }
{ "type":"ACK", "clientMsgId":"c-91f", "msgId":"m-77231", "status":"SENT" }
{ "type":"RECEIPT", "msgId":"m-77231", "status":"DELIVERED|READ" }
```

`clientMsgId` makes sends **idempotent**, since the client retries after a flaky connection.

REST: `GET /conversations/{id}/messages?before=<seq>&limit=50`, `POST /groups`, `POST /media/upload-url` (pre-signed URL, the client uploads directly to object storage and sends the URL in a message).

## 4. Data model

Access patterns: fetch the latest N messages of a conversation, page backwards, mark delivered and read, list a user's conversations.

```text
messages(conversation_id PARTITION KEY, seq CLUSTERING KEY DESC, msg_id, sender_id, body, type, created_at)
conversation(conversation_id, type, members[], created_at)
user_conversations(user_id PARTITION KEY, last_activity_ts CLUSTERING KEY DESC, conversation_id, unread_count)
inbox / undelivered(recipient_id, msg_id, ...)     // pending for offline users
```

Wide-column store: partition by `conversation_id`, order by `seq`, so one conversation's history is a sequential read. Hot groups produce big partitions, so bucket by time (`conversation_id, month`) for very large groups. `seq` is a per-conversation monotonically increasing number assigned by the server (see ordering).

## 5. High-level design

```text
 Client A --WS--> [LB] --> Chat gateway 1 (holds A's socket) --+
                                                               |  1. persist + assign seq
                                                               v
                                                   +-----------------------+
                                                   | Chat service          |
                                                   +-----+-------+---------+
                                                         |       |
                                     message store <-----+       +---> presence/session registry (Redis)
                                     (Cassandra)                      userId → gateway node(s)
                                                         |
                                       2. route: lookup recipient's gateway
                                                         v
                                             Pub/Sub or Kafka (topic per gateway)
                                                         |
 Client B <--WS-- Chat gateway 2 (holds B's socket) <----+
 
 Recipient offline → store in undelivered inbox + push notification service (FCM/APNs)
```

Send flow (1:1):
1. A sends over WS. Gateway 1 forwards to the chat service.
2. The chat service validates, assigns `msgId` and `seq`, persists the message (durable first), and returns `ACK SENT` to A.
3. It looks up B in the session registry. If B is online on gateway 2, publish the message to gateway 2's channel, which writes to B's socket. B's client acks, producing `DELIVERED`, which flows back to A.
4. If B is offline, keep the message in the inbox and trigger a push notification. On reconnect, B syncs from its last seen `seq` per conversation.
5. `READ` receipts are sent when B opens the conversation.

## 6. Deep dive: connection layer

- Gateways are stateful in that they hold sockets, but contain no business state. Scale by adding nodes, using an L4 or L7 load balancer to spread new connections (least connections), and handle graceful drain on deploy by asking clients to reconnect elsewhere.
- Tuning: raise file descriptor limits, use non-blocking I/O (Netty, Spring WebFlux, or vertx), keep per-connection memory small (tens of KB), and use heartbeats (ping/pong every 30 s) to detect dead sockets.
- **Session registry:** Redis hash `user:{id} → {gatewayId, deviceId}` with a TTL refreshed by heartbeat. Users with several devices have several entries.
- **Reconnect storms:** when a gateway dies, 50,000 clients reconnect at once. Use jittered exponential backoff on the client, and capacity headroom.
- **Fan-out routing:** gateways subscribe to a Redis Pub/Sub channel or Kafka topic keyed per gateway (`gw-17`). The chat service publishes to the destination gateway only, not broadcast.

## 7. Deep dive: ordering and message IDs

- Order matters per conversation, not globally. Assign a **sequence number per conversation**, via a per-conversation counter (Redis `INCR`, or by routing all writes for a conversation to one partition/owner so the owner increments locally). A Kafka topic partitioned by `conversation_id` preserves the order naturally.
- Alternative: Snowflake-style time-ordered IDs, which order messages well enough across senders when clocks are close, and use the server clock only.
- Clients show messages ordered by `seq`, and fetch gaps when they notice a missing number.
- **Idempotency:** dedupe by `(conversation_id, clientMsgId)`.

## 8. Deep dive: group chat

- **Small groups (under ~500):** fan-out on write. For each member, push to their gateway or inbox. A message to a 500-member group is 500 deliveries. Store the message once per conversation, and keep per-member delivery state in a lightweight structure.
- **Very large channels (Telegram channels, 100k+ members):** do not fan out per member on write. Use fan-out on read, where clients pull from the channel log by `seq`, with push notifications as a nudge.
- Group membership is cached. Membership changes are events and affect who receives later messages.

## 9. Deep dive: presence

Online status means a live socket. Maintain `presence:{user}` in Redis with TTL (about 30 s), refreshed by heartbeats. Publishing every online and offline change to all of a user's contacts is expensive (celebrity with a million contacts), so only fan out to users who currently have that contact's chat open, or let clients poll for visible contacts. "Last seen" is written lazily on disconnect, with rate limiting. Presence can be eventually consistent.

## 10. Media

Upload using a pre-signed object-storage URL, then send a message with the media key, thumbnail and size. Thumbnails and transcoding happen in workers. Serve through a CDN with signed URLs. Keep the chat path free of large payloads.

## 11. Trade-offs and bottlenecks

| Decision | Trade-off |
|----------|-----------|
| WebSocket | Real-time and efficient vs stateful routing and reconnect handling |
| Persist before ACK | Durability vs a few ms of latency |
| Wide-column store | Write scale vs limited query flexibility |
| Fan-out on write for groups | Fast delivery vs write amplification for big groups |
| Presence precision | Freshness vs cost, so lazy and TTL based |
| Per-conversation seq | Strong ordering vs a partition owner as a possible hotspot |

Failure scenarios: gateway crash (clients reconnect, sync missed messages by `seq`), chat service crash after persisting and before ACK (client resends with the same `clientMsgId`, deduped), broker lag (messages stay safe in the store, delivered on sync), regional outage (multi-region with the conversation's home region).

## 12. Follow-up questions

- How would you add end-to-end encryption? (Signal protocol: per-device keys, server stores ciphertext only, key exchange via prekeys. Server cannot index content.)
- How do you sync multiple devices? (Each device has its own cursor `lastSeq` per conversation and its own session entry. Messages are delivered to every device.)
- How would you implement message search? (Index on device for E2E systems, or Elasticsearch fed asynchronously for server-readable systems.)
- How do you delete or edit messages? (Tombstone or edit events with a new version, propagated like messages.)

---

## Interview Q&A

**Q1. Why WebSocket and not HTTP polling?**  
Persistent bidirectional connections cut latency and per-message overhead, and allow server push. Polling wastes requests and adds delay. Long polling works as a fallback.

**Q2. How does a message reach the recipient's server?**  
The session registry in Redis maps users to gateways. The chat service publishes to the target gateway's channel (Redis Pub/Sub or Kafka), and the gateway writes to the socket.

**Q3. What if the recipient is offline?**  
Persist the message, mark it undelivered, send a push notification, and on reconnect the client syncs everything after its last known `seq`.

**Q4. How do you guarantee ordering?**  
Per-conversation sequence numbers assigned by a single owner for that conversation (partitioned by conversation ID). Clients sort by `seq` and fetch gaps.

**Q5. How do you avoid duplicate messages on client retry?**  
The client attaches a unique `clientMsgId`. The server dedupes on `(conversationId, clientMsgId)` and returns the existing result.

**Q6. Which database and why?**  
A wide-column store (Cassandra or ScyllaDB) partitioned by conversation and clustered by sequence gives high write throughput, sequential history reads, and horizontal scale. Metadata like users and groups can stay in a relational store.

**Q7. How do you handle a 100,000 member group?**  
Do not fan out per member. Store the message once in the channel log, notify online members through lightweight signals or pub/sub, and have clients pull by `seq`. Use push notifications in batches.

**Q8. How do you scale the number of connections?**  
Many gateway nodes with tuned OS limits and non-blocking I/O, 50k or more connections each, with a registry for routing, and client reconnect backoff with jitter to avoid storms.

**Q9. How do you implement read receipts at scale?**  
Send receipts as small events batched per conversation (for example "read up to seq 412"), not per message, which cuts traffic. Store per-member read cursors.

**Q10. How would you handle presence for millions of users?**  
Heartbeat-refreshed TTL keys in Redis, updates fanned out only to interested viewers, and eventual consistency. Avoid broadcasting every transition to all contacts.

---

## Say this in 60 seconds

"Clients hold WebSockets to stateless-logic gateways. A send persists first, with a per-conversation sequence and a client message ID for idempotency, then ACKs. A Redis session registry maps users to gateways, and the chat service publishes to the right gateway's channel. Offline users get a push notification and sync by last sequence on reconnect. Messages live in a wide-column store partitioned by conversation. Small groups fan out on write, huge channels use pull. Presence uses heartbeat TTLs and is eventually consistent."

**Next:** [Case: e-commerce order and payment](08-system-design/case-ecommerce-order-payment.md)
