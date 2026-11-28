# Case study: e-commerce order and payment (Flipkart / Amazon style)

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Distributed systems theory](08-system-design/distributed-systems-theory.md) · [Microservices](08-system-design/microservices-architecture.md) · [Messaging](08-system-design/messaging-and-streaming.md) · [REST API basics](07-rest-api/README.md)

---

## 1. Requirements

**Functional**
- Browse and search catalogue (out of scope in depth, assume a search service).
- Cart, checkout, place order, pay (UPI, cards, net banking, COD, wallet).
- Inventory reservation so we do not oversell.
- Order lifecycle and status tracking: created, payment pending, confirmed, packed, shipped, delivered, cancelled, refunded.
- Cancellation and refunds. Notifications.

**Non-functional**
- **Correctness over speed for money and stock:** no double charge, no lost payment, no overselling.
- High availability for browse, strong guarantees for checkout.
- Handle flash sales (50x traffic spikes on a few SKUs).
- Auditability: every state change recorded.
- Payment provider calls are slow and fail often, so design for timeouts and unknown outcomes.

## 2. Estimation

```text
10 M orders/day average → ~115 orders/s; flash sale peak 10,000 orders/s on the checkout path
Each order ~ 3 items, ~2 KB → 20 GB/day orders, ~7 TB/year
Browse traffic 100x checkout → handled by cache/CDN/search, not the order DB
Payments: one payment attempt per order plus retries ≈ 1.3x
```

Insight: checkout writes are modest on average but spiky on hot SKUs, and inventory contention on one SKU is the real bottleneck.

## 3. Service decomposition

```text
Catalog | Cart | Pricing/Promotions | Inventory | Order | Payment | Shipping | Notification | Refund
```

Each owns its database. Order is the **orchestrator or source of truth for order state**. Inventory owns stock counts. Payment owns payment attempts and talks to the gateway (Razorpay, PayU, Stripe, bank APIs).

## 4. API (key calls)

```http
POST /api/v1/orders
Idempotency-Key: 4c1e0f...
{ "cartId":"c-1", "addressId":"a-9", "paymentMethod":"UPI" }
201 Created   { "orderId":"O-1001", "status":"PAYMENT_PENDING", "paymentSessionId":"ps-77" }

POST /api/v1/payments/{paymentId}/confirm     (client returns from gateway)
GET  /api/v1/orders/{id}
POST /api/v1/orders/{id}/cancel
POST /webhooks/payment                         (gateway → us, signed)
```

The idempotency key stops duplicate orders when a user double-taps or the mobile app retries after a timeout.

## 5. Data model

```sql
orders(id PK, user_id, status, total_amount, currency, address_id, idempotency_key UNIQUE, version, created_at, updated_at)
order_items(order_id, sku, qty, unit_price, tax)
order_status_history(order_id, from_status, to_status, reason, at)

inventory(sku PK, warehouse_id, available, reserved, version)
reservation(id PK, order_id, sku, qty, status[HELD|CONFIRMED|RELEASED], expires_at)

payment(id PK, order_id, amount, status[INITIATED|PENDING|SUCCESS|FAILED|REFUNDED],
        gateway, gateway_txn_id UNIQUE, attempt_no, created_at)
outbox(id, aggregate_id, type, payload, published)
```

Store money as integer minor units (paise) or `DECIMAL`, never floating point. Snapshot price and address into the order at purchase time.

## 6. High-level flow (saga)

```text
 Client ──> Order Service ──(1) create order PENDING + outbox──> Kafka
                                  │
            (2) Inventory: reserve stock (TTL 10 min)  ── fail → order REJECTED
                                  │ ok
            (3) Payment: create payment, redirect user to gateway
                                  │
            (4) Gateway webhook → Payment marks SUCCESS ── fail/timeout → release stock, order CANCELLED
                                  │ ok
            (5) Order CONFIRMED → Inventory commits stock (reserved → sold)
                                  │
            (6) Shipping, Notification events
```

Orchestration is done by the Order service (or a workflow engine such as Temporal or Camunda) with a state machine, and events flow through Kafka using the outbox pattern.

```text
Order states:  CREATED → STOCK_RESERVED → PAYMENT_PENDING → PAID → CONFIRMED → SHIPPED → DELIVERED
                               │               │
                               ▼               ▼
                          REJECTED     CANCELLED (stock released, refund if paid)
```

Compensations: payment failure or timeout releases the reservation. A cancellation after payment triggers a refund. Every compensating step is idempotent.

## 7. Deep dive: inventory and overselling

Problem: 100 units, 10,000 concurrent buyers.

- **Atomic conditional update in the DB:** `UPDATE inventory SET available = available - :q, reserved = reserved + :q WHERE sku = :s AND available >= :q`. If 0 rows are updated, there is no stock. Correct and simple. A single hot row becomes a contention point (row lock waits).
- **Optimistic locking:** version column with retries. Poor under heavy contention (many retries).
- **Redis pre-reservation for flash sales:** keep a stock counter in Redis, decrement atomically with a Lua script (`DECRBY` if enough). Accepted requests proceed to create orders, and rejected ones fail fast without touching the DB. Reconcile Redis counts with the DB. A Redis loss must be recoverable from the DB (rebuild the counter from `available` and active reservations).
- **Queue-based admission:** put requests in a queue per hot SKU and process serially, so no lock contention. Give users a "you are in line" experience.
- **Split hot stock into buckets** (SKU split into 10 sub-counters), reducing row contention, with rebalancing.
- **Reservation with expiry:** hold stock for around 10 minutes while the user pays. A scheduled job (or delayed message) releases expired holds. A late payment success after release needs handling: re-check stock, or refund.

## 8. Deep dive: payments (the hard part)

Rules to state:

1. **Never trust the browser redirect alone.** The gateway's signed server-to-server **webhook** (and a status API check) decides the payment outcome.
2. **Idempotent payment creation.** One payment row per order attempt, a unique `gateway_txn_id`, and idempotency keys on gateway calls.
3. **Unknown outcome:** a timeout calling the gateway does not mean failure. Mark the payment `PENDING`, then reconcile: poll the gateway status API with backoff and process webhooks. Do not release stock or charge again until the state is known.
4. **Webhook handling:** verify the HMAC signature, make processing idempotent (ignore duplicates, tolerate out-of-order events), reply 200 quickly and process asynchronously.
5. **Reconciliation job:** daily compare gateway settlement files with your payment table. Fix mismatches (paid at the gateway but pending locally, and the reverse). This catches what online flows miss, and is expected in fintech interviews.
6. **No card data:** use the gateway's hosted page or tokens, to stay out of PCI-DSS scope for card numbers. Do not log payment details.
7. **Refunds:** an asynchronous workflow with its own state machine, partial refunds, and idempotent refund requests.
8. **UPI specifics (India):** collect request or intent flow, the user approves in their UPI app, callback is asynchronous and can arrive late or never. Collect requests expire (about 5 to 10 minutes), so poll status near expiry.

```java
@Transactional
public void onPaymentWebhook(WebhookEvent e) {
    if (!signatureValid(e)) throw new SecurityException("bad signature");
    Payment p = payments.findByGatewayTxnIdForUpdate(e.txnId());       // row lock
    if (p.isTerminal()) return;                                         // duplicate or late event
    if (e.success()) {
        p.markSuccess();
        outbox.add(new PaymentSucceeded(p.orderId(), p.id()));          // same transaction
    } else {
        p.markFailed(e.reason());
        outbox.add(new PaymentFailed(p.orderId(), p.id()));
    }
}
```

## 9. Deep dive: consistency choices

- Order DB, payment DB and inventory DB are separate. No distributed transaction. The saga drives them to a consistent final state, and the UI shows intermediate states ("Payment processing").
- **Outbox** guarantees events are published when state commits. **Inbox/idempotent consumers** guarantee a repeated event does nothing.
- Order state transitions are guarded by a state machine and optimistic locking (`version`) so two events cannot jump states illegally.
- Time-outs: orders stuck in `PAYMENT_PENDING` for over N minutes go to a sweeper that checks the gateway and cancels or confirms.
- **Price and promotion consistency:** re-validate price, stock and coupon at order creation (the cart price may be stale), and show the user a price-change message instead of silently charging more.

## 10. Scaling and flash sales

- Browse path: CDN, cache, search index, read replicas. Product pages are cacheable. Stock shown is approximate ("only 3 left").
- Queue and virtual waiting room in front of checkout, rate limiting per user ([rate limiter](08-system-design/case-rate-limiter.md)).
- Order DB sharded by `user_id` (an order and its items live together, "my orders" is a single-shard query). Lookups by `order_id` embed the shard hint in the ID or use a lookup table.
- Scale Kafka partitions keyed by `orderId`, so one order's events stay ordered.
- Degrade gracefully: turn off recommendations, reviews and non-critical calls during peak.

## 11. Trade-offs

| Decision | Trade-off |
|----------|-----------|
| Saga over 2PC | Availability vs temporary inconsistent states |
| Reserve stock before payment | Better UX vs held stock that expires. Abandoned holds block others |
| Redis stock counter | Throughput vs reconciliation complexity |
| Webhook as source of truth | Correct, but needs reconciliation and retries |
| COD | Higher cancellation and RTO risk, so limit by risk score |

## 12. Follow-up questions

- A payment succeeded at the gateway but the order was cancelled because the hold expired. What now? (Detect in the webhook handler, check stock again, confirm if available, otherwise trigger an automatic refund and notify the user.)
- How do you prevent double charging? (Idempotency keys, one active payment per order, unique gateway transaction ID, and the status-before-retry rule.)
- How do you handle partial shipments and partial refunds? (Model shipments and refund lines at item level, with states per item.)
- How do you design the order history query for millions of users? (Sharded by user, denormalised order summary table or an Elasticsearch read model.)

---

## Interview Q&A

**Q1. Why a saga and not a distributed transaction here?**  
Order, inventory and payment are separate services with separate stores, and the payment gateway is an external system that cannot join a transaction. A saga with compensations (release stock, refund) gives availability and a consistent end state, at the cost of visible intermediate states.

**Q2. How do you prevent overselling during a flash sale?**  
Atomic conditional decrement (`WHERE available >= qty`) in the DB, or a Redis counter decremented in a Lua script in front, with reservations that expire, and reconciliation between Redis and the DB.

**Q3. How do you make order creation idempotent?**  
The client sends an `Idempotency-Key` stored with a unique constraint on the order. A retry returns the original response. A concurrent duplicate waits or gets `409`.

**Q4. The gateway call timed out. Did the customer pay?**  
Unknown. Mark `PENDING`, do not retry the charge blindly or release stock. Query the gateway status API and process webhooks until a terminal state is known. A reconciliation job catches the remaining cases.

**Q5. Why not trust the redirect back from the payment page?**  
It comes through the user's browser and can be forged, dropped (tab closed) or repeated. The signed server-to-server webhook and status check are the source of truth.

**Q6. How do you handle duplicate or out-of-order webhooks?**  
Verify the signature, lock the payment row, ignore events if the state is already terminal, and apply transitions through a state machine so an old event cannot move the state backwards.

**Q7. How do you release stock for abandoned checkouts?**  
Reservations carry `expires_at`. A scheduler or delayed message releases expired holds atomically (state `HELD` to `RELEASED`, `available += qty`). Handle a late payment success by re-reserving or refunding.

**Q8. How do you shard the orders table?**  
By `user_id`, so a user's orders are co-located and "my orders" hits one shard. Order ID lookups embed shard information or use a directory. Cross-user analytics goes to a warehouse fed by CDC.

**Q9. How do you ensure the order event is published exactly when the order is saved?**  
Transactional outbox: write the event with the order in one DB transaction, and a relay publishes it to Kafka. Consumers are idempotent.

**Q10. How do you store money?**  
Integer minor units or `BigDecimal` with fixed scale, with currency code. Never `double`. Snapshot price and tax at purchase time.

**Q11. How would you implement refunds?**  
A separate state machine (`REQUESTED`, `PROCESSING`, `SUCCESS`, `FAILED`), idempotent requests to the gateway keyed by refund ID, support for partial amounts, async confirmation, and reconciliation with settlement reports.

**Q12. Where do you use strong consistency here?**  
Inside each service's local transaction (stock decrement, payment state change, order transition). Across services we use eventual consistency with sagas.

---

## Say this in 60 seconds

"Checkout is a saga over Order, Inventory and Payment, each with its own DB, with events through Kafka and the outbox pattern. Stock is reserved with an atomic conditional update (Redis counter in front for flash sales) and holds expire. Payment is created idempotently, and the gateway webhook, verified and idempotent, decides the outcome, with status polling and daily reconciliation for unknowns. Failures compensate by releasing stock and refunding. Orders are sharded by user, and I protect checkout with queues and rate limits during sales."

**Next:** [Case: news feed](08-system-design/case-news-feed-twitter.md)
