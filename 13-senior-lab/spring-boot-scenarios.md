# Spring Boot production scenarios

Each scenario is a real failure pattern. Decide your answer first, then check it.

## Scenario 1: the audit log that never rolls back independently

```java
@Service
public class OrderService {

    @Transactional
    public void placeOrder(Order o) {
        orderRepo.save(o);
        audit("ORDER_PLACED", o.getId());      // direct call on this
        if (o.getTotal().signum() <= 0) throw new IllegalArgumentException("bad total");
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void audit(String event, Long id) {
        auditRepo.save(new AuditLog(event, id));
    }
}
```

```quiz
Q: The order fails validation and the transaction rolls back. What happens to the audit row?
- It is committed, because REQUIRES_NEW starts a separate transaction
+ It is rolled back too, because `audit` was called through `this` and never went through the proxy
- It is never created
- Spring throws an exception at startup
? Self-invocation bypasses the proxy, so `REQUIRES_NEW` is ignored and `audit` joins the outer transaction. Fix: move `audit` to another bean (`AuditService`) and inject it. Alternatives are `TransactionTemplate`, or self-injection, but a separate bean is the clearest.
```

**Variation:** the same bug applies to `@Cacheable`, `@Async`, `@Retryable` and `@PreAuthorize` on a method called from the same class.

**Variation 2:** if `audit` were in another bean and the outer transaction rolled back *after* `audit` committed, would the audit row stay? Yes. That is the point of `REQUIRES_NEW`, and also the risk: the audit says "placed" for an order that does not exist. Decide whether you want that.

## Scenario 2: checked exception, no rollback

```java
@Transactional
public void pay(Payment p) throws IOException {
    paymentRepo.save(p);
    gateway.charge(p);          // throws IOException (checked)
}
```

```quiz
Q: `gateway.charge` throws `IOException`. Is the saved payment rolled back?
+ No. By default only RuntimeException and Error trigger rollback
- Yes, any exception rolls back
- Only if `readOnly = false`
- Yes, but only in the test profile
? Fix with `@Transactional(rollbackFor = Exception.class)`, or wrap the checked exception in a runtime exception. More important design question: you called a remote system inside a database transaction. See the next scenario.
```

## Scenario 3: the connection pool that runs dry

Symptoms: p99 latency jumps from 80 ms to 30 s. Logs show `HikariPool-1 - Connection is not available, request timed out after 30000ms`. CPU is low and the database looks idle.

```mermaid
flowchart TD
  A[Request arrives] --> B[Open transaction: takes 1 connection]
  B --> C[Call slow payment API inside the transaction]
  C --> D[Connection held for the entire call]
  D --> E[10 slow calls = all 10 pool connections held]
  E --> F[New requests wait 30s then fail]
```

```quiz
Q: What is the best first fix?
- Raise `maximumPoolSize` to 200
+ Take the remote call out of the transaction, so the connection is held only during database work
- Increase `connectionTimeout`
- Switch to a bigger database instance
? A larger pool only moves the failure point and can overload the database (more connections is not more throughput). Shorten the time each request holds a connection. Also set a client timeout on the remote call, and enable `leakDetectionThreshold` to find code that never returns connections.
```

<details>
<summary>How do you size a Hikari pool?</summary>

Start small. A common rule of thumb from the HikariCP docs is about `(core_count * 2) + effective_spindle_count`, then measure. Default `maximumPoolSize` is 10. Check three numbers in metrics: active connections, **pending threads** (waiting for a connection), and connection acquire time. If pending is above zero often, find out why connections are held so long before raising the limit. Remember `instances x pool size` must stay under the database's `max_connections`.
</details>

## Scenario 4: LazyInitializationException and N+1

```java
@Entity class Order {
    @OneToMany(mappedBy = "order") List<Item> items;   // lazy by default
}

@GetMapping("/orders")
List<OrderDto> list() {
    return orderRepo.findAll().stream()
        .map(o -> new OrderDto(o.getId(), o.getItems().size()))   // line A
        .toList();
}
```

```quiz
Q: With `spring.jpa.open-in-view=false` and no wrapping transaction, what happens at line A?
- Items load normally
+ LazyInitializationException, because the session is closed
- NullPointerException
- An empty list is returned
? With open-in-view on (the Spring Boot default, which logs a warning), the call works but runs one extra query per order, which is the N+1 problem. Turning it off exposes the problem early.

Q: Which fix is best for this read-only listing?
- Change `items` to `FetchType.EAGER` everywhere
+ Use a query that fits the use case: `@EntityGraph` or `join fetch`, or a DTO projection with `count`
- Add `@Transactional` to the controller
- Cache the whole `findAll` result in a static list
? EAGER on the mapping affects every query and often makes things worse. For a count you do not need the items at all: `select o.id, count(i) ... group by o.id` into a DTO. Beware `join fetch` on a collection combined with pagination: Hibernate paginates in memory (a warning is logged).
```

**How to prove it:** set `spring.jpa.properties.hibernate.generate_statistics=true`, or log SQL in a test, and assert the number of queries. A test that counts statements stops this regression from coming back.

## Scenario 5: `@Async` that silently loses context

```java
@Async
public void sendEmail(Long orderId) {
    log.info("sending for {}", orderId);               // traceId missing in log
    var user = SecurityContextHolder.getContext()...   // null
}
```

```quiz
Q: Which of these are NOT propagated to an `@Async` method by default?
- Only the transaction
- Only the security context
+ The transaction, the SecurityContext and logging MDC values (traceId)
- Nothing is lost, they are inherited
? These use `ThreadLocal`, and the work runs on another thread. Use a `TaskDecorator` to copy MDC, `DelegatingSecurityContextAsyncTaskExecutor` for security, and pass ids as parameters. Never rely on the caller's transaction in the async method.

Q: Spring Boot auto-configures a `ThreadPoolTaskExecutor` for `@Async`. What is its main production risk?
- It has only 1 thread
+ Core size 8 with an unbounded queue: a burst queues work without limit, and the queue grows in memory
- It rejects all tasks
- It runs tasks inside the HTTP thread
? Define your own executor bean with a bounded queue and a `CallerRunsPolicy` or an explicit rejection handler, and name the thread prefix so thread dumps are readable.
```

## Scenario 6: circular dependency and singleton state

```quiz
Q: `A` injects `B` through its constructor and `B` injects `A` through its constructor. On Spring Boot 2.6 and later, what happens?
- It works with a warning
+ Startup fails with a circular reference error, because circular references are prohibited by default
- A proxy is generated and it works
- Only `@Lazy` beans fail
? The cycle is a design smell: extract the shared logic into a third bean, or publish an event. `spring.main.allow-circular-references=true` hides the problem, so use it only as a temporary bridge.

Q: A singleton `@Service` has a field `private User currentUser` set at the start of each request. What is the bug?
- None, Spring creates one service per request
+ All requests share one instance, so users overwrite each other's `currentUser` (a data leak between users)
- It fails to compile
- The field is reset after each call
? Singletons must be stateless, or hold only thread-safe state. Pass the user as a parameter or read it from the security context.
```

## Scenario 7: duplicate payment on retry

A mobile client times out and retries `POST /payments`. The first request actually succeeded. The customer is charged twice.

<details>
<summary>How do you design for this?</summary>

**Mechanism:** `POST` is not idempotent, and a network timeout does not tell the client whether the server processed the request.

**Fix:**
1. The client sends an `Idempotency-Key` header (a UUID created once per user action).
2. The server stores `key -> response` (or a status) in a table with a **unique constraint** on the key, created in the same transaction as the payment.
3. A retry with the same key returns the stored result instead of charging again.
4. Concurrent duplicates: the unique constraint makes the second insert fail, so catch `DataIntegrityViolationException` and read back the first result.
5. Expire keys after a window (for example 24 hours).

**Also:** call the payment provider with its own idempotency key, because your database transaction cannot roll back the provider's charge.

**Variation:** "Events are published to Kafka after the DB commit." Use the **transactional outbox**: write the event to an outbox table in the same transaction and let a relay publish it. Consumers must be idempotent because delivery is at-least-once.
</details>

## Scenario 8: configuration that fails in production only

<details>
<summary>The app works locally, and in Kubernetes it fails with <code>Could not resolve placeholder 'db.password'</code>. What do you check, in order?</summary>

1. Which **profile** is active (`spring.profiles.active`) and which file defines the property.
2. The environment variable name. `DB_PASSWORD` binds to `db.password` through relaxed binding, but `DB-PASSWORD` does not.
3. Property **precedence**: command line args, then env vars, then `application-{profile}` files, then `application.yml`. A value you think is overriding may be overridden itself.
4. Use `/actuator/configprops` and `/actuator/env` (secured) to see the resolved value and its source.
5. Prefer `@ConfigurationProperties` with `@Validated` so a missing value fails at startup with a clear message, instead of a `NullPointerException` at the first request.

Secrets belong in a secret store (Kubernetes Secret, Vault), not in the image or the repo.
</details>

## Final check

```quiz
Q: `@Transactional(readOnly = true)` is placed on a method that calls `repo.save(x)`. What is the safest statement?
- It throws immediately at the `save` call
+ It is a hint. Behaviour depends on the provider and database. With Hibernate it skips dirty checking and may not flush, so do not rely on it to enforce read-only
- It makes `save` faster by caching
- It is the same as `@Transactional(propagation = SUPPORTS)`
? Use `readOnly = true` on query-only methods for a performance hint and intent, not as a safety mechanism.

Q: Two users edit the same record at the same time and the last save overwrites the first silently. What is the standard JPA fix?
- `synchronized` on the service method
+ Optimistic locking with a `@Version` column, handling `ObjectOptimisticLockingFailureException` with a retry or a conflict response
- Make the entity `final`
- Use `@Transactional(isolation = SERIALIZABLE)` on every method
? `synchronized` only works inside one JVM. `@Version` adds `where version = ?` to the update and detects a lost update across instances. Return HTTP 409 and let the client refresh, or retry for idempotent internal operations.
```

Related: [Transactional and internals](05-spring-boot/interview/transactional-and-internals.md), [JPA / Hibernate](05-spring-boot/interview/jpa-hibernate.md), [Database transactions and locking](10-database/transactions-and-locking.md).
