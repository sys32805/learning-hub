# Microservices with Spring: resilience, messaging, observability

**Level:** SDE-2 / SDE-3
**Home:** [Spring interview](05-spring-boot/interview/README.md) | **Theory:** [Microservices architecture](08-system-design/microservices-architecture.md) | [Messaging and streaming](08-system-design/messaging-and-streaming.md)

---

## 1. Service-to-service calls
```java
@Bean RestClient restClient(RestClient.Builder b) {              // Spring 6.1+. RestTemplate is in maintenance mode.
    return b.baseUrl("http://inventory-service")
            .requestFactory(factoryWithTimeouts())              // ALWAYS set connect and read timeouts
            .build();
}

// declarative client (Spring 6)
@HttpExchange("/inventory")
interface InventoryClient {
    @GetExchange("/{sku}") Stock get(@PathVariable String sku);
}
```
Rules: timeouts on every call, retries only for **idempotent** operations, circuit breaker, a fallback, correlation id header propagated.

## 2. Resilience4j
```java
@CircuitBreaker(name = "inventory", fallbackMethod = "fallback")
@Retry(name = "inventory")
@Bulkhead(name = "inventory")
@TimeLimiter(name = "inventory")
public Stock get(String sku) { return client.get(sku); }

Stock fallback(String sku, Throwable t) { return Stock.unknown(sku); }
```
```yaml
resilience4j:
  circuitbreaker:
    instances:
      inventory:
        slidingWindowSize: 20
        failureRateThreshold: 50          # open when 50% of last 20 calls fail
        waitDurationInOpenState: 10s      # then half-open, allow a few trial calls
        permittedNumberOfCallsInHalfOpenState: 3
  retry:
    instances:
      inventory:
        maxAttempts: 3
        waitDuration: 200ms
        enableExponentialBackoff: true
        exponentialBackoffMultiplier: 2
```
| Pattern | Protects against |
|---------|------------------|
| Timeout | Waiting forever on a slow dependency |
| Retry + backoff + jitter | Transient failures. Without jitter, retries synchronise into a storm |
| Circuit breaker | Hammering a failing dependency. States: closed, open, half-open |
| Bulkhead | One slow dependency using all threads. Separate pools or semaphores |
| Rate limiter | Overloading a downstream |
| Fallback | Give a degraded answer (cache, default) |

Order matters: Retry(CircuitBreaker(RateLimiter(TimeLimiter(Bulkhead(function))))) is the default aspect order. Retries multiply load: 3 layers each retrying 3 times means 27 calls.

## 3. Gateway, discovery, config
- **Spring Cloud Gateway:** routing, auth check, rate limit (Redis), header rewrite.
- **Discovery:** Eureka or Consul. On Kubernetes, use the platform's service DNS and skip Eureka.
- **Config:** Spring Cloud Config, Consul, or Kubernetes ConfigMap and Secret. Secrets in Vault or a cloud secret manager.
- **Client-side load balancing:** Spring Cloud LoadBalancer.

## 4. Kafka with Spring
```java
@KafkaListener(topics = "orders", groupId = "inventory", concurrency = "3")
public void on(OrderPlaced event, Acknowledgment ack) {
    if (processed.exists(event.id())) { ack.acknowledge(); return; }   // idempotent consumer
    inventory.reserve(event);
    processed.save(event.id());
    ack.acknowledge();                                                  // commit offset after success
}
```
Producer side: `acks=all`, `enable.idempotence=true`, key by entity id so one entity keeps order within a partition.

| Topic | Key points |
|-------|-----------|
| Delivery | At-least-once is default. Design consumers to be idempotent (dedupe by event id, upserts). |
| Ordering | Only within a partition. Same key goes to the same partition. |
| Parallelism | Max consumers in a group = partition count. |
| Retries | Non-blocking retry topics (`@RetryableTopic`), then a **dead-letter topic** for poison messages. |
| Rebalance | Slow processing exceeds `max.poll.interval.ms` and triggers one. Keep handlers short or tune. |
| Lag | Consumer lag is the key health metric. |
| Exactly-once | Kafka transactions work inside Kafka. For DB + Kafka use outbox plus idempotent consumers. |

## 5. Saga and outbox
- **Saga (orchestration):** an orchestrator tells services to act and to compensate on failure (reserve stock, charge payment, if payment fails release stock). **Choreography:** services react to each other's events. Orchestration is easier to follow, choreography has less coupling.
- **Outbox:** in one local transaction save the business change and an `outbox` row. A relay (poller or Debezium CDC) publishes rows to Kafka. This avoids "DB committed but event lost".
- **Idempotency key:** the client sends a unique key, the server stores the result for it, so retries don't duplicate payments.
- Detail: [Order and payment case](08-system-design/case-ecommerce-order-payment.md).

## 6. Security between services
- Edge: JWT validated at the gateway or each service (Spring Security resource server).
- Internal: mTLS or service-mesh identity, or token propagation / client-credentials OAuth2.
- Never trust headers set by clients, such as `X-User-Id`, unless the gateway strips and sets them.

## 7. Observability: logs, metrics, traces
**Logs:** structured JSON, include `traceId`, `spanId`, user/request id (MDC). Ship to ELK or Loki. Don't log secrets or full PII.

**Metrics (Micrometer):**
```java
Counter orders = Counter.builder("orders.placed").tag("channel", "web").register(registry);
Timer.builder("payment.latency").publishPercentiles(0.5, 0.95, 0.99).register(registry);
```
Expose `/actuator/prometheus`, scrape with Prometheus, chart in Grafana. Watch the **RED** method for services (Rate, Errors, Duration) and **USE** for resources (Utilisation, Saturation, Errors). Keep tag cardinality low (no user id as a tag).

**Tracing:** Spring Boot 3 uses Micrometer Tracing with OpenTelemetry. The `traceparent` header propagates across HTTP and Kafka. View in Jaeger, Tempo or Zipkin.

**Health:** `/actuator/health/liveness` (restart me) and `/readiness` (send me traffic) map to Kubernetes probes.

**Alerts:** alert on symptoms (error rate, latency SLO burn, consumer lag), not on every CPU spike.

## 8. Deployment and delivery
- Build once, deploy the same image to every environment, config from the environment.
- Rolling or blue-green or canary deployments, with readiness probes and graceful shutdown (`server.shutdown=graceful`).
- Database changes: backward-compatible, expand then contract (add column, deploy code, backfill, drop old later).
- See [DevOps basics](11-devops/README.md).

## 9. Interview answers
**Q: Monolith or microservices?**
Start with a modular monolith. Split when teams, scaling or release cadence demand it. Microservices add network failure, data consistency and operational cost.

**Q: How do you handle a failing downstream?**
Timeout, bounded retry with backoff and jitter on idempotent calls, circuit breaker, bulkhead, fallback or cached data, and alert on the breaker state.

**Q: Two services need to stay consistent?**
No distributed transaction. Use saga plus outbox plus idempotent consumers, and accept eventual consistency.

**Q: How do you trace one request through 6 services?**
Propagate a trace context header, use OpenTelemetry instrumentation, put the trace id in every log line.

**Q: A Kafka consumer is lagging. What do you check?**
Processing time per message, partition count vs consumers, rebalances, slow downstream calls or DB, batch size, and whether a poison message is retrying forever.
