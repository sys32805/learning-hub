# Case study: notification system (push, SMS, email)

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Uses:** [Messaging and streaming](08-system-design/messaging-and-streaming.md) · [Rate limiter](08-system-design/case-rate-limiter.md) · [Reliability](08-system-design/reliability-and-security.md)

---

## 1. Requirements

**Functional**
- Send notifications over multiple channels: mobile push (FCM and APNs), SMS, email, in-app.
- Triggered by services (order shipped, OTP, password reset), by schedules (reminders) and by campaigns (marketing blast to millions).
- User preferences: per channel and per category opt-out, quiet hours, language.
- Templates with localisation and variables.
- Delivery tracking: sent, delivered, opened, failed.

**Non-functional**
- Scale: 10 million notifications per day average, with bursts (a campaign of 5 million sent over 10 minutes).
- OTP and transactional messages: low latency (under 5 s end to end) and high priority.
- At-least-once delivery, with deduplication so users do not get repeats.
- Respect provider rate limits and cost (SMS is paid per message).
- Compliance: honour opt-outs, DND registry rules for SMS in India (TRAI), consent and unsubscribe links.

## 2. Estimation

```text
10 M/day → ~115/s average. Campaign burst: 5 M in 10 min ≈ 8,300/s.
Mix: 70% push, 20% email, 10% SMS.
Storage per notification record: ~1 KB → 10 GB/day → 3.6 TB/year (keep hot 30-90 days, archive the rest).
Peak dispatch capacity needed: ~10,000/s across channels → workers scale horizontally; providers' limits dominate.
```

The numbers show the system is queue and provider-bound, not database-bound, so design around buffering and rate control.

## 3. API

```http
POST /api/v1/notifications
Idempotency-Key: 7d6f...
{
  "userId": "u123",
  "type": "ORDER_SHIPPED",
  "channels": ["PUSH","EMAIL"],          // optional, otherwise from preferences
  "templateId": "order_shipped_v3",
  "data": { "orderId": "O-889", "eta": "Friday" },
  "priority": "NORMAL",                   // CRITICAL (OTP) | HIGH | NORMAL | BULK
  "scheduleAt": null
}
202 Accepted { "notificationId": "n-5521" }
```

Respond `202` once the request is validated and durably queued. Provide `GET /notifications/{id}` for status, and `PUT /users/{id}/preferences`.

## 4. Data model

```text
notification(id, user_id, type, template_id, payload_json, priority, status, created_at, idempotency_key UNIQUE)
delivery(id, notification_id, channel, provider, provider_msg_id, status, attempts, last_error, sent_at, delivered_at)
user_preference(user_id, channel, category, enabled, quiet_start, quiet_end, locale)
device_token(user_id, platform, token, last_seen, active)
template(id, version, channel, locale, subject, body)
```

Use a relational DB for preferences and templates (small, read-heavy, cached). For the large delivery log use a partitioned table by day, or Cassandra, or ship to Elasticsearch. Device tokens are cleaned when FCM or APNs report them invalid.

## 5. High-level design

```text
 Producers (Order, Auth, Marketing)         Scheduler / Campaign service
          |                                           |
          v                                           v
   +--------------+     validate, dedupe,     +------------------+
   | Notification | --> check preferences --> |  Kafka topics    |
   | API service  |     render template       |  by priority:    |
   +------+-------+                           |  critical / high |
          |  outbox                           |  / normal / bulk |
          v                                   +----+--------+----+
   +--------------+                                |        |
   |  Notification|                         +------v--+ +---v-------+ +----------+
   |  DB          |                         | Push    | | Email     | | SMS      |
   +--------------+                         | workers | | workers   | | workers  |
                                            +----+----+ +----+------+ +----+-----+
                                                 |           |             |
                                            FCM / APNs    SES/SendGrid   SMS gateway
                                                 \___ provider callbacks / webhooks ___/
                                                          |
                                                  status updates → DB, analytics
```

Pipeline: accept, validate, dedupe, resolve preferences and channels, render, enqueue per channel by priority, workers call providers with retries, and provider webhooks update delivery state.

## 6. Deep dive: reliability and idempotency

- **Accept durably first.** Write the notification row and an outbox event in one transaction, then publish ([outbox pattern](08-system-design/distributed-systems-theory.md)). The API returns `202` after the commit.
- **Idempotency key** from the producer prevents duplicate sends if a caller retries. A unique constraint on the key does the work.
- **Worker retries:** transient provider errors (timeouts, 5xx, 429) are retried with exponential backoff and jitter via retry topics. Permanent errors (invalid token, bad number) are not retried. After N attempts go to a DLQ.
- **Dedup at the worker:** before calling the provider, check that this `(notificationId, channel)` was not already sent (a row with a unique key, or Redis `SET NX` with TTL). Crash between provider call and DB update can still produce a duplicate, so aim for at-least-once and minimise duplicates, since providers rarely support idempotency keys (some do, use them).
- **Fallback channels:** if push fails or the device is unreachable, send SMS for critical items (OTP), after a short wait. Control cost and spam.

## 7. Deep dive: priority and fairness

Use separate topics (or queues) per priority and dedicated worker pools, so a 5 million marketing blast never delays an OTP. Within bulk traffic, throttle: campaign service releases messages at a rate (for example 2,000/s) and spreads them over time windows, and honours per-user quiet hours. Alert on **consumer lag** of the critical topic.

## 8. Deep dive: provider integration

- Wrap each provider behind an interface (`PushProvider`, `SmsProvider`) so you can switch or fail over (SMS vendor A to vendor B), with a **circuit breaker** per provider and an automatic routing rule.
- Respect provider rate limits with a token bucket in the worker ([rate limiter](08-system-design/case-rate-limiter.md)).
- Batch where the API allows it (FCM multicast, SES bulk) to raise throughput.
- Use **webhooks and callbacks** for delivery receipts. Verify signatures, process them idempotently, and map provider IDs back to your delivery rows.
- SMS in India: DLT registration of sender IDs and templates is mandatory, so the template system stores DLT template IDs and the content must match the registered template exactly.

```java
@KafkaListener(topics = "notif.sms.critical", groupId = "sms-workers", concurrency = "6")
public void handle(SmsJob job) {
    if (!dedupe.firstTime(job.notificationId(), "SMS")) return;
    try {
        String providerId = smsClient.send(job.phone(), job.renderedText());   // circuit breaker inside
        deliveries.markSent(job.notificationId(), providerId);
    } catch (TransientProviderException e) {
        throw e;                                   // error handler → retry topic with backoff
    } catch (PermanentProviderException e) {
        deliveries.markFailed(job.notificationId(), e.getMessage());   // no retry
    }
}
```

## 9. Deep dive: preferences, templates, scheduling

- **Preferences check** before enqueue: global opt-out, category opt-out, quiet hours (queue for later). Cache preferences in Redis with invalidation on update. Transactional messages (OTP) bypass marketing preferences but follow legal rules.
- **Templates:** versioned, localised, rendered by a template engine (Thymeleaf, Freemarker, Mustache). Validate variables at creation, and render in the worker so templates can change without redeploying producers.
- **Scheduling:** store `scheduleAt`. A scheduler polls due items (`WHERE schedule_at <= now AND status='SCHEDULED' ... FOR UPDATE SKIP LOCKED`, limited batch) or uses a delayed queue. Multiple scheduler instances are safe thanks to row locking. For millions of timed events use bucketed time partitions.
- **Aggregation and digest:** collapse multiple events (10 likes) into one notification, using a short windowed key in Redis or a stream processor.
- **User-level rate cap:** avoid spamming one user (max N pushes per hour per category).

## 10. Trade-offs

| Decision | Trade-off |
|----------|-----------|
| At-least-once | Possible duplicates vs never losing OTPs |
| Separate priority topics | More infrastructure vs OTP isolation |
| Render in worker | Flexibility vs worker CPU |
| Multiple SMS vendors | Resilience and price vs complexity, and DLT handling per vendor |
| Store full history | Debuggability and audits vs storage, so TTL or archive |

## 11. Observability

Metrics: accepted, sent, delivered, failed per channel and provider, send latency p95 by priority, consumer lag, DLQ size, provider error rates, cost per channel. Trace a notification ID through all stages. Alert on OTP delivery success rate dropping, a classic business-critical signal.

## 12. Follow-up questions

- How do you guarantee an OTP arrives in 5 seconds? (Dedicated critical topic and workers, multiple SMS vendors with failover, no batching delay, short retries.)
- How do you send to 50 million users? (Campaign service chunks the audience, streams user IDs in pages, throttles to the provider limit, uses idempotent chunk jobs so a crash can resume.)
- How do you handle unsubscribe? (Link with a signed token updates preferences, and honour it within the legal window.)
- How would you support in-app notifications in real time? (WebSocket or SSE plus an inbox table, see [Chat system](08-system-design/case-chat-system.md).)

---

## Interview Q&A

**Q1. Why put a queue between the API and the senders?**  
It absorbs bursts, isolates slow or failing providers from callers, allows retries, and lets each channel scale independently. The API only needs to persist and acknowledge.

**Q2. How do you avoid duplicate notifications?**  
Caller idempotency keys with a unique constraint, a dedupe check per notification and channel in the worker, idempotent handling of provider callbacks. Accept that rare duplicates are the price of at-least-once delivery.

**Q3. How do you make sure marketing blasts do not delay OTPs?**  
Separate topics and worker pools per priority, throttled release of bulk traffic, and monitoring of lag on the critical path.

**Q4. A provider is down. What do you do?**  
A circuit breaker opens, traffic fails over to a secondary vendor, messages retry with backoff meanwhile, and the DLQ and replay tool handle leftovers. Alert on provider error rate.

**Q5. How do you handle invalid device tokens?**  
Treat FCM or APNs "unregistered" responses as permanent failures, mark the token inactive, and do not retry. Refresh tokens when the app reports them.

**Q6. How do you schedule a million reminders?**  
Persist with `scheduleAt` in a partitioned table, have multiple scheduler workers claim due rows with `SKIP LOCKED` in small batches and publish to the queue. Alternatively use a delayed queue or time-bucketed topics.

**Q7. Which database for the delivery log?**  
High-volume append and lookup by notification ID or user ID: Cassandra, or partitioned relational tables with retention. Preferences and templates are small and fit relational plus a cache.

**Q8. How do you respect user preferences and quiet hours?**  
Evaluate preferences before enqueueing, delay messages falling in quiet hours to the window end, cache preferences with invalidation, and exempt critical transactional messages according to policy and law.

**Q9. How do you track delivery status?**  
Store a delivery row per channel, update from provider webhooks or polling, and emit events to analytics. Some channels (SMS, email) report delivery asynchronously, and push often only reports acceptance by FCM.

**Q10. What are the exactly-once concerns here?**  
The provider call is a non-idempotent side effect. A crash after the call and before recording it causes a repeat. Reduce the window with dedupe records written before the call (state `SENDING`), use provider idempotency keys where offered, and accept rare duplicates.

---

## Say this in 60 seconds

"Producers call a notification API that validates, dedupes by idempotency key, checks preferences and templates, stores the record with an outbox event and returns 202. Kafka topics by priority feed channel workers for push, email and SMS, so campaigns never delay OTPs. Workers dedupe, call providers behind circuit breakers and token buckets, retry transient errors with backoff and send permanent failures to a DLQ. Provider webhooks update delivery state. At-least-once delivery with dedupe keeps duplicates rare, and I watch lag, provider error rates and OTP success."

**Next:** [Case: chat system](08-system-design/case-chat-system.md)
