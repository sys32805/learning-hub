# Microservices architecture

**Level:** SDE-2 / SDE-3  
**Home:** [System Design](08-system-design/README.md)  
**Related:** [Distributed systems theory](08-system-design/distributed-systems-theory.md) · [Messaging](08-system-design/messaging-and-streaming.md) · [Spring core basics](05-spring-boot/interview/core-basics.md) · [Spring security](05-spring-boot/interview/security.md)

---

## 1. Monolith vs microservices

| | Modular monolith | Microservices |
|---|------------------|---------------|
| Deploy | One unit | Independent per service |
| Data | One DB, joins | DB per service, no joins across |
| Consistency | ACID transactions | Eventual (sagas) |
| Latency | In-process calls | Network calls, failures |
| Team scaling | Merge conflicts, shared release | Teams own services |
| Ops cost | Low | High (CI/CD, observability, discovery, security) |

Say honestly: start with a **modular monolith**, split when team size, deploy cadence or scaling needs demand it. Microservices solve organisational scaling problems more than technical ones. A distributed monolith (services that must be deployed together, share a DB) has all the costs and none of the benefits.

## 2. Service boundaries

Use **Domain-Driven Design**: split by **bounded context** (Orders, Payments, Inventory, Catalog), each with its own model and language. A service should own its data and change for one business reason. Warning signs of bad boundaries: chatty calls between two services, shared tables, a change that needs several services edited and released together, circular dependencies.

Rules of thumb: one team owns a service, a service can be rewritten in a few weeks, and database per service.

## 3. Communication

- **Synchronous (REST, gRPC):** simple request/response. Creates temporal coupling and cascading failure. Use for queries and when the caller needs the answer now.
- **Asynchronous (events, queues):** decoupled, resilient, but eventually consistent. Use for workflows and notifications. See [Messaging](08-system-design/messaging-and-streaming.md).
- Avoid long synchronous chains (A → B → C → D). Availability multiplies and latency adds.
- **API composition / BFF:** a service or gateway fetches from several services and merges. For heavy read joins, maintain a CQRS read model instead.

## 4. Service discovery and configuration

- **Client-side discovery:** the client asks a registry (Eureka, Consul) and load balances (Spring Cloud LoadBalancer).
- **Server-side / platform discovery:** Kubernetes Services and DNS handle it. Most new systems on Kubernetes need no Eureka.
- **Config:** externalise (Kubernetes ConfigMaps and Secrets, Spring Cloud Config, Vault). Never bake secrets into images. Use feature flags for risky releases.

## 5. Resilience patterns

Every remote call needs a **timeout**. Then layer:

- **Retry with exponential backoff and jitter:** only for idempotent operations and transient errors. Bound the attempts. Retries multiply load during an outage (retry storm), so cap them and combine with a circuit breaker.
- **Circuit breaker:** states CLOSED, OPEN (fail fast for a wait period), HALF_OPEN (probe with a few calls). Prevents piling threads on a dead dependency and gives it time to recover.
- **Bulkhead:** isolate resources (separate thread pools or semaphores per dependency) so one slow service cannot exhaust all threads.
- **Rate limiter and load shedding:** protect yourself under overload.
- **Fallback:** cached or default response, degrade gracefully.
- **Timeouts budget:** the caller timeout must be larger than the callee's own downstream timeouts to avoid wasted work, and total deadline should propagate.

```java
@Service
class InventoryClient {
    private final RestClient rest;

    @CircuitBreaker(name = "inventory", fallbackMethod = "fallback")
    @Retry(name = "inventory")
    @Bulkhead(name = "inventory")
    @TimeLimiter(name = "inventory")   // needs CompletableFuture return type
    public CompletableFuture<Stock> stock(String sku) {
        return CompletableFuture.supplyAsync(() ->
            rest.get().uri("/stock/{sku}", sku).retrieve().body(Stock.class));
    }
    CompletableFuture<Stock> fallback(String sku, Throwable t) {
        return CompletableFuture.completedFuture(Stock.unknown(sku));
    }
}
```

```yaml
resilience4j:
  circuitbreaker:
    instances:
      inventory:
        slidingWindowSize: 20
        failureRateThreshold: 50
        waitDurationInOpenState: 10s
        permittedNumberOfCallsInHalfOpenState: 3
  retry:
    instances:
      inventory:
        maxAttempts: 3
        waitDuration: 200ms
        enableExponentialBackoff: true
        exponentialBackoffMultiplier: 2
```

Aspect order in Resilience4j Spring: Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( function ) ) ) ) ).

## 6. Data management

- **Database per service.** Others access data via API or events.
- **Queries across services:** API composition, or a read model built from events.
- **Transactions across services:** Saga and outbox, see [Distributed systems theory](08-system-design/distributed-systems-theory.md).
- **Shared reference data:** replicate via events, or call with caching.
- **Event sourcing** can serve as the write model: store events, derive state. Use only where audit trails and replay matter.

## 7. Patterns to name in interviews

- **API gateway,** **BFF,** **sidecar** (a helper process next to the service, like Envoy), **service mesh** (Istio, Linkerd: mTLS, retries, traffic splitting without app code).
- **Strangler fig:** migrate a monolith gradually. Route some paths to new services via a facade and shrink the monolith over time. Add an **anti-corruption layer** to translate between old and new models.
- **Database-per-service with CDC** to keep data in sync.
- **Idempotent receiver,** **competing consumers,** **claim check** (put the big payload in object storage and send a reference).

## 8. Observability

Three pillars plus one:

- **Logs:** structured JSON with `traceId`, `userId`, service, level. Centralise (ELK, Loki). Put a correlation ID in MDC and propagate via header (`traceparent`).
- **Metrics:** RED (Rate, Errors, Duration) per endpoint, USE (Utilisation, Saturation, Errors) per resource. Micrometer to Prometheus to Grafana.
- **Traces:** a trace is a tree of spans across services (OpenTelemetry, Zipkin, Jaeger, Micrometer Tracing). Shows where latency goes.
- **Alerts and dashboards:** alert on symptoms (error rate, p99, saturation, consumer lag), not on causes.
- Health: Actuator liveness and readiness probes.

## 9. Deployment strategies

- **Rolling:** replace pods gradually. Needs backward-compatible versions.
- **Blue-green:** two full environments, switch traffic at once, easy rollback, double the cost.
- **Canary:** send 1 to 5 percent of traffic to the new version, watch metrics, then ramp up. Automated rollback on SLO breach.
- **Feature flags:** deploy dark, enable per user or percentage. Decouples deploy from release.
- **Database changes:** expand and contract. Add nullable column, deploy code that writes both, backfill, switch reads, drop the old column later.
- Containers: Docker image per service, Kubernetes for scheduling, HPA for autoscaling, resource requests and limits, readiness and liveness probes, graceful shutdown (`server.shutdown=graceful`, `terminationGracePeriodSeconds`).

## 10. Security between services

Terminate user auth at the gateway (OAuth2/JWT), pass the identity downstream (propagate token or signed internal claims), authorise in each service, and use **mTLS** between services (service mesh). Secrets in Vault or Kubernetes Secrets, short-lived credentials. See [Security](05-spring-boot/interview/security.md).

## 11. Testing

Unit tests for logic, **contract tests** (Pact, Spring Cloud Contract) so provider changes do not break consumers, integration tests with Testcontainers, and a few end-to-end tests. Test failure paths with fault injection (timeouts, 500s).

## 12. Common anti-patterns

- Shared database between services.
- Too fine-grained nano-services and chatty calls.
- Synchronous chains without timeouts or circuit breakers.
- No idempotency on retried calls.
- Missing correlation IDs, so incidents cannot be traced.
- Breaking API changes without versioning (see [REST API basics](07-rest-api/README.md)).

---

## Interview Q&A

**Q1. When would you NOT use microservices?**  
Small team, unclear domain, early product, low scale. The operational and consistency costs are not repaid. A modular monolith with clean module boundaries keeps the option to split later.

**Q2. How do you decide service boundaries?**  
By bounded contexts from domain modelling, team ownership, and data ownership. A good boundary minimises cross-service calls and shared data, and lets a service deploy independently. If two services always change together, merge them.

**Q3. How do services communicate and when do you choose each style?**  
REST or gRPC for queries that need an immediate answer. Events through a broker for workflows, notifications and decoupling. Use events to replicate data to avoid synchronous dependencies on hot paths.

**Q4. Explain the circuit breaker pattern.**  
It tracks failures of a remote call. After a failure rate threshold it opens and fails fast without calling, so threads are not wasted and the dependency can recover. After a wait period it goes half-open, tries a few calls, and closes if they succeed.

**Q5. Retry vs circuit breaker: how do they interact?**  
Retry handles transient blips, circuit breaker handles sustained failure. Retries without limits amplify an outage (retry storm). Use bounded retries with backoff and jitter inside a circuit breaker, and only for idempotent operations.

**Q6. What is a bulkhead?**  
Resource isolation per dependency, such as a separate thread pool or semaphore limit, so a slow downstream cannot use all threads and bring down unrelated functions, like watertight compartments in a ship.

**Q7. How do you handle a transaction across Order, Payment and Inventory services?**  
Saga with local transactions and compensations, coordinated by events (choreography) or an orchestrator. Use outbox for reliable publishing and idempotent handlers. Accept intermediate states such as `PENDING`.

**Q8. How would you query data that lives in different services?**  
API composition for simple cases with parallel calls and timeouts. For heavy or frequent queries, build a read model (CQRS) fed by events, stored in a suitable store like Elasticsearch.

**Q9. What is the strangler fig pattern?**  
Incrementally replace a monolith: put a routing facade in front, move one capability at a time into a new service, route that path to it, and keep the rest in the monolith until it is empty. Lower risk than a big-bang rewrite.

**Q10. How do you trace a request across services?**  
Generate a trace ID at the edge, propagate it in W3C `traceparent` headers and message headers, add it to MDC so logs include it, and export spans via OpenTelemetry or Micrometer Tracing to Jaeger or Zipkin.

**Q11. Canary vs blue-green?**  
Blue-green switches all traffic between two environments: instant rollback, double resources, all users exposed at once. Canary exposes a small slice first and expands as metrics stay healthy, limiting blast radius, but needs routing control and good observability.

**Q12. How do you handle config and secrets?**  
Externalise config per environment (ConfigMaps, Spring Cloud Config), keep secrets in Vault or Kubernetes Secrets, inject at runtime, rotate, and never commit them. Use feature flags for behaviour switches.

**Q13. What is a service mesh and do you need one?**  
A layer of sidecar proxies that handle mTLS, retries, timeouts, traffic splitting and telemetry without code changes. Useful with many services and strict security needs. It adds operational complexity, so many teams start with libraries (Resilience4j) and add a mesh later.

**Q14. How do you prevent cascading failure?**  
Timeouts on every call, circuit breakers, bulkheads, bounded queues, load shedding and rate limiting, fallbacks, and capacity headroom. Test with chaos experiments.

**Q15. How do you keep APIs backward compatible between independently deployed services?**  
Additive changes only (new optional fields), tolerant readers that ignore unknown fields, versioned endpoints or events for breaking changes, consumer-driven contract tests, and deprecation periods.

---

## Say this in 60 seconds

"I start with a modular monolith and split by bounded context when team or scaling needs justify it, with a database per service. Calls that need answers use REST or gRPC with timeouts, retries with jitter, a circuit breaker and bulkheads. Workflows use events, sagas and the outbox. I propagate a trace ID and watch RED metrics and consumer lag. I deploy with canary and feature flags, and keep database changes backward compatible. A distributed monolith is the failure mode I avoid."

**Next:** [Reliability and security](08-system-design/reliability-and-security.md)
