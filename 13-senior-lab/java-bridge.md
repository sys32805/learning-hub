# Java bridge: from another stack to confident Java

## 1. Concept map

You already know these ideas. Learn the Java and Spring name, and the one difference that matters.

| You know | Java / Spring equivalent | The difference that bites |
|----------|--------------------------|---------------------------|
| .NET DI container (`IServiceCollection`) | Spring `ApplicationContext`, `@Bean`, `@Component` | Default scope is **singleton**, so any mutable field is shared across all requests |
| ASP.NET middleware / Express middleware | Servlet `Filter`, Spring `HandlerInterceptor` | Filters run before Spring MVC, interceptors run inside it. Order is explicit via `@Order` |
| EF Core / Sequelize / SQLAlchemy | JPA with Hibernate, Spring Data | A managed entity is **auto-flushed** at commit. You do not call `save` for changes to a loaded entity |
| `async` / `await`, Promises | `CompletableFuture`, virtual threads (Java 21) | Java blocks a thread per request by default. There is no event loop unless you choose WebFlux |
| `appsettings.json`, `.env` | `application.yml`, profiles, `@ConfigurationProperties` | Env var `MY_APP_NAME` binds to `my.app.name` through relaxed binding |
| LINQ, array methods, list comprehension | `Stream` API | Streams are single-use and lazy. Nothing runs without a terminal operation |
| `IDisposable` / `using`, `with` | `AutoCloseable` / try-with-resources | Resources close in reverse order, and close-time exceptions are *suppressed*, not lost |
| NuGet, npm, pip | Maven, Gradle | Dependency conflicts are resolved by *nearest definition wins* in Maven |
| Attributes, decorators | Annotations | Annotations do nothing alone. A processor or a proxy must act on them |
| Python GIL / Node single thread | True parallel threads | You now own thread safety. Shared mutable state needs a design |

## 2. The mental model that explains most Spring "magic"

Spring wraps your bean in a **proxy**. Annotations such as `@Transactional`, `@Cacheable` and `@Async` are implemented in that proxy. A call that does not pass through the proxy gets none of that behaviour.

```mermaid
sequenceDiagram
  participant C as Caller bean
  participant P as Proxy (Spring)
  participant T as Your bean
  C->>P: placeOrder()
  P->>P: begin transaction
  P->>T: placeOrder()
  T->>T: this.audit() (direct call, no proxy)
  T-->>P: return
  P->>P: commit or rollback
  P-->>C: result
```

`this.audit()` skips the proxy, so an `@Transactional(REQUIRES_NEW)` or `@Async` on `audit()` is ignored. This single idea answers about a third of senior Spring questions.

## 3. Predict the output

```quiz
Q: What does this print?
> Integer a = 127, b = 127;
> Integer c = 128, d = 128;
> System.out.println((a == b) + " " + (c == d));
- true true
+ true false
- false false
- false true
? `Integer.valueOf` caches -128 to 127, so `a == b` compares the same object. 128 creates two objects, so `==` compares references. Always use `equals` for boxed types. This is the standard sign of a developer who has not been bitten by it yet.

Q: What does this print?
> BigDecimal x = new BigDecimal("2.0");
> BigDecimal y = new BigDecimal("2.00");
> System.out.println(x.equals(y) + " " + (x.compareTo(y) == 0));
- true true
- false false
+ false true
- true false
? `BigDecimal.equals` compares value and scale, so 2.0 and 2.00 differ. `compareTo` compares numeric value. This matters for money in `HashMap` keys and `Set` membership. Use `stripTrailingZeros()` or `compareTo`.

Q: What happens here?
> List<Integer> list = Arrays.asList(1, 2, 3);
> list.add(4);
- list becomes [1, 2, 3, 4]
- It returns false
+ UnsupportedOperationException
- ArrayIndexOutOfBoundsException
? `Arrays.asList` returns a fixed-size list backed by the array. `set` works, `add` and `remove` throw. `List.of` is fully immutable and also rejects null elements.

Q: What happens?
> List<Integer> nums = new ArrayList<>(List.of(1, 2, 3, 4));
> for (Integer n : nums) {
>   if (n == 2) nums.remove(n);
> }
- Removes 2 and finishes normally
+ ConcurrentModificationException
- IndexOutOfBoundsException
- Removes every element
? The iterator is fail-fast. A structural change outside the iterator is detected on the next `next()`. Use `nums.removeIf(n -> n == 2)` or `Iterator.remove()`. (Removing the second-to-last element happens to skip the check, which is why this bug survives testing.)

Q: What does this method return?
> static int f() {
>   try { throw new RuntimeException("x"); }
>   finally { return 42; }
> }
- It throws RuntimeException
+ 42
- It does not compile
- 0
? A `return` inside `finally` replaces the pending exception. The exception disappears silently. Static analysers flag this, and reviewers should reject it.
```

## 4. Practical questions with model answers

<details>
<summary>Your service handles a "transfer money" request using a <code>HashMap&lt;String, Account&gt;</code> shared by all requests. It works in testing and loses updates in production. Why, and what do you change?</summary>

**Behaviour:** concurrent requests overwrite each other's balance updates, and the map can even corrupt internally.

**Mechanism:** `HashMap` is not thread-safe. Also, `get` then `put` is a *check-then-act* race even on a thread-safe map. Two threads read balance 100, both write their own result.

**Evidence:** reproduce with 50 threads and a `CountDownLatch`, then compare the expected total with the actual total.

**Fix:** use `ConcurrentHashMap.compute(key, (k, v) -> ...)` for an atomic per-key update. For anything that really must persist, the database is the source of truth, so use a transaction and either `@Version` optimistic locking or `SELECT ... FOR UPDATE`.

**Trade-off:** in-memory state is lost on restart and does not work with more than one instance. That alone is usually the reason to move it to the database.

**Variation:** "Now there are 3 instances behind a load balancer." A JVM-level lock no longer helps. You need a database lock, optimistic locking, or a distributed lock, and idempotency on the request.
</details>

<details>
<summary>A teammate from Node asks: "Why not just spawn a new thread per request?" What do you tell them?</summary>

**Behaviour:** it works at low load and fails under spikes.

**Mechanism:** a platform thread costs roughly 1 MB of stack reserved plus kernel scheduling. Thousands of threads cause memory pressure and context switching, and an unbounded count can end in `OutOfMemoryError: unable to create native thread`.

**Fix:** a bounded `ThreadPoolExecutor` with a bounded queue and an explicit rejection policy (backpressure). On Java 21, virtual threads (`Executors.newVirtualThreadPerTaskExecutor()`) make thread-per-request cheap for *blocking* I/O work, but they do not make CPU-bound work faster and you must not pool them.

**Watch out:** a virtual thread blocked inside a `synchronized` block pins its carrier thread on Java 21 (fixed in Java 24). Prefer `ReentrantLock` in hot blocking paths.
</details>

<details>
<summary>You inherit code that stores <code>Date</code> and formats it with a shared <code>SimpleDateFormat</code> field. What is wrong?</summary>

`SimpleDateFormat` keeps mutable internal state while parsing and formatting, so sharing it across threads produces wrong dates or exceptions that appear only under load. Replace it with `java.time` (`Instant`, `LocalDate`, `ZonedDateTime`) and `DateTimeFormatter`, which is immutable and thread-safe. Store timestamps as UTC `Instant` and convert to a zone only at the edge.

**Variation:** "The business rule is 'end of day in the customer's timezone'." Store the zone id (`Europe/Paris`), not an offset, because offsets change with daylight saving.
</details>

<details>
<summary>When would you choose <code>Optional</code>, and when is it a smell?</summary>

Use it as a **return type** to signal "might be absent". Avoid it as a field, a method parameter, or a collection element, and never call `get()` without a check. Prefer `orElseThrow`, `map` and `ifPresentOrElse`. For collections return an empty collection, not `Optional<List<T>>`. `Optional` is not serialisable by default, so do not put it in entities or DTOs.
</details>

## 5. Self-test

```quiz
Q: Which statement about Java method arguments is correct?
- Objects are passed by reference, primitives by value
+ Everything is passed by value. For objects, the value is a copy of the reference
- Arrays are passed by reference
- It depends on whether the parameter is `final`
? Reassigning a parameter inside the method never changes the caller's variable. Mutating the object it points to does change what the caller sees.

Q: You put a custom class in a `HashSet`, then change a field used in `hashCode()`. What happens to `set.contains(obj)`?
- It still returns true
+ It usually returns false, because the object sits in the old bucket
- It throws ConcurrentModificationException
- The set rehashes automatically
? Hash-based collections do not re-bucket mutated keys. Use immutable keys, or never mutate fields that feed `equals` and `hashCode`.

Q: A `parallelStream()` is used to call a slow REST service for each item. What is the main risk?
- Results arrive out of order and cannot be collected
+ It runs on the shared common ForkJoinPool, so blocking calls starve other parallel streams in the JVM
- It always runs sequentially
- It cannot use lambdas
? Parallel streams are for CPU-bound, side-effect-free work. For blocking I/O use your own executor or virtual threads.
```
