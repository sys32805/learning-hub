# Why: SOLID, records and sealed types, patterns, thread safety, Object methods

Part of [OOPs, three levels of why](13-senior-lab/oops-why.md). Code on this page was compiled and run on JDK 25.0.3 unless marked otherwise. Where behaviour depends on the Java version, the version is named.

---

## C16. Why SOLID, and why is Liskov the one interviewers dig into?

**Spine:** SOLID is five rules for keeping a change in one place. Liskov (LSP) is the one with a test you can run: any child must work wherever the parent is expected.

**Analogy:** A spare part sold as "fits any model X". If it fits but the brakes behave differently, it is not a spare part. **Breaks at:** parts have a physical spec. In code the spec is mostly in the parent's documentation and tests, so it is easy to break without noticing.

### Level 1: What does each letter mean, in one line with one example?

<details>
<summary>Model answer, example, next question</summary>

**Say it:**

| Letter | Rule | Example |
|--------|------|---------|
| S | One reason to change per class | `InvoicePdfRenderer` separate from `InvoiceCalculator`, so a layout change does not touch tax logic |
| O | Add behaviour by adding code, not editing working code | A new `PaymentMethod` class, no new `if` in `OrderService` ([C09](13-senior-lab/oops-why-pillars.md)) |
| L | A subtype must keep the parent's promises | Any `List` must keep insertion order for `get(i)` |
| I | Small interfaces, so clients depend only on what they use | `Readable` and `Writable` instead of one `FileStore` with 20 methods |
| D | High-level code owns an abstraction, and the detail implements it | `OrderService` uses its own `PaymentGateway` interface, and `RazorpayGateway` implements it |

**Interviewer follows up:** "Give me a Liskov violation that compiles fine."

</details>

### Level 2: Why does `Square extends Rectangle` break Liskov?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A rectangle's promise is that setting the width does not change the height. A square must keep both equal, so it breaks the promise. Code written for `Rectangle` gets wrong answers when handed a `Square`, and nothing fails at compile time.

**Example (run on JDK 25.0.3):**

```java
class Rect { int w, h; void setW(int x) { w = x; } void setH(int x) { h = x; } int area() { return w * h; } }
class Sq extends Rect {
    @Override void setW(int x) { w = x; h = x; }
    @Override void setH(int x) { w = x; h = x; }
}
Rect r = new Sq(); r.setW(5); r.setH(4);
System.out.println(r.area());   // 16, a caller expecting a 5 x 4 rectangle expects 20
```

Fix: do not make `Sq` a subtype of a mutable `Rect`. Use immutable shapes (`record Square(int side)`) behind a `Shape` interface with `area()`.

**Interviewer follows up:** "So what are the rules, beyond 'do not surprise the caller'?"

</details>

### Level 3: What are the formal rules, and how does Java enforce some of them?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A subtype may accept more and promise more, never the reverse. Preconditions cannot be stronger, postconditions cannot be weaker, invariants must hold, and no new exceptions the caller does not expect. Java checks the type-level part: an override may return a narrower type (covariant return, implemented with a compiler-generated bridge method), may not throw broader checked exceptions, and may not narrow access. The behaviour part (what `setW` does) only tests can check, so run the parent's test suite against every subtype.

**JDK example:** `Collections.unmodifiableList` returns a `List` whose `add` throws `UnsupportedOperationException`. The `List` documentation marks `add` as optional, so it is allowed, but callers that assume a mutable list fail at run time. It is the best-known LSP trade-off in the JDK.

**Three terms people mix up:** *Dependency Inversion (DIP)* is a design rule about who owns the interface. `OrderService` defines `PaymentGateway`, and the Razorpay adapter implements it, so the source-code dependency points toward the abstraction. *Dependency Injection (DI)* is a technique: the object receives its collaborators from outside, usually through the constructor. *Inversion of Control (IoC)* is the general idea that a framework, such as the Spring container, creates and calls your objects. You can use DI without DIP (inject a concrete class) and DIP without any container (`new OrderService(new RazorpayGateway())` in `main`).

**Interviewer follows up:** "Which SOLID rule do you break most often in Spring code?" *SRP: a `@Service` that grows to 20 methods. The signal is a constructor with many dependencies. Split by use case.*

</details>

**What-if:** Make `Rect` and `Sq` immutable records with only `area()`. Predict if the violation remains. *No. Without `setW` there is no promise about independent sides to break.*

**Trap:** "Liskov means a subclass can be cast to the parent." Every subclass can be. The rule is about behaviour.

**When not to:** Do not split a 50-line class into five interfaces "for ISP" when one client uses it. SOLID is about where change happens. A class that never changes does not need it.

**Pushback:** *Interviewer: "SOLID leads to too many tiny classes."* Reply: "Applied everywhere, yes. I apply it where changes cluster: payment providers, notification channels, pricing rules."

**If you come from:** The rules are language-neutral. Go and Rust have no inheritance, so LSP applies to interface implementations there.

**Version line:** No version dependence. Covariant return types: Java 5.

**Revise the basics:** [SOLID](03-dsa-and-interview/oops/solid.md).

```quiz
Q: What does area() return?
> Rect r = new Sq();   // Sq keeps w == h in both setters
> r.setW(5);
> r.setH(4);
> r.area();
- 20
+ 16
- 25
- Compile error
? setH(4) sets both sides to 4. A caller written for Rect expects 20, which is the Liskov violation.

Q: Which override is allowed by Java and keeps Liskov at the type level?
+ Parent returns Number, child returns Integer
- Parent throws IOException, child throws Exception
- Parent method is public, child method is protected
- Parent takes Object, child overrides with a String parameter
? Covariant returns are allowed. Broader exceptions and narrower access are compile errors. A different parameter type is an overload, not an override.

Q: In a Spring service, which sign most often means SRP is broken?
- The class has an interface
+ The constructor takes many unrelated dependencies
- The class is annotated with @Service
- The class has a private method
? Each dependency is usually a reason to change. Many unrelated ones mean many reasons.
```

---

## C26. Why records and sealed types, and why not Lombok?

**Spine:** A record is a language-level immutable data carrier. A sealed type is a closed list of subtypes. Together they model data with a fixed set of shapes, checked by the compiler.

**Analogy:** A printed receipt (fixed fields, no edits) and a short menu of receipt types (paid, refunded, failed). **Breaks at:** a receipt that lists a mutable thing, such as a basket, can still change. A record is only shallowly immutable.

### Level 1: Why records?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A data class needs a constructor, accessors, `equals`, `hashCode` and `toString`. A record (Java 16) generates them from one line, so there is no code to get wrong. A compact constructor holds validation and defensive copies.

**Example:**

```java
record Booking(String id, int seats, List<String> names) {
    Booking {
        if (seats < 1) throw new IllegalArgumentException("seats");
        names = List.copyOf(names);    // without this, the caller can change names later
    }
}
```

**Interviewer follows up:** "Lombok already does this. Why records?"

</details>

### Level 2: Record or Lombok, and where do records not fit?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A record is part of the language: no annotation processor, no IDE plugin, and the semantics are in the JLS. Lombok `@Value` is similar on older Java versions. Records cannot extend a class, cannot have extra instance fields and have final fields. So they do not fit JPA entities, which need a no-argument constructor, mutable state and a subclass proxy for lazy loading. They fit DTOs, query projections, events and values such as `Money`. Jackson supports records since 2.12.

**More record rules:** A record cannot extend a class (it extends `java.lang.Record`) but can implement interfaces. The generated `equals` compares an array component by reference, so use a `List` or override `equals`. You can override an accessor, for example to return a copy.

**Example:** A Spring Data projection `record OrderSummary(String id, long total)` used in a JPQL constructor expression works. `@Entity record Order(...)` does not.

**Interviewer follows up:** "What does sealed add?"

</details>

### Level 3: What do sealed types and pattern matching give together?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `sealed interface PaymentResult permits Success, Failed` (Java 17) means no other class can implement it. The rules (JLS 8.1.6, run on JDK 25.0.3): each permitted subclass must directly extend the sealed class, must be in the same module (or the same package, when the code is in the unnamed module), and must declare exactly one of `final`, `sealed` or `non-sealed`. Leaving all three off is a compile error ("sealed, non-sealed or final modifiers expected"). Records are implicitly final, and enums are implicitly final or sealed (sealed when a constant has a body). `non-sealed` deliberately reopens that branch, so anyone may extend it, and the compiler can no longer treat it as closed. You may omit `permits` when the subclasses are in the same source file. From Java 21 (JEP 441), a `switch` over a sealed type with record patterns is checked for completeness: forget a case and it does not compile, with no `default` needed. Adding a third case breaks every switch that does not handle it, which is what you want for closed domains.

**Example:**

```java
sealed interface PaymentResult permits Success, Failed { }
record Success(String txId) implements PaymentResult { }
record Failed(String reason) implements PaymentResult { }

String show(PaymentResult r) {
    return switch (r) {
        case Success(String tx) -> "paid " + tx;
        case Failed(String why) -> "failed: " + why;
    };   // add a third record and this method stops compiling
}
```

**Interviewer follows up:** "Polymorphism or switch over sealed types?" *If the set of types is open and operations are fixed, use polymorphism. If the set of types is closed and operations keep being added, a sealed switch is clearer ([C09](13-senior-lab/oops-why-pillars.md)).*

</details>

**What-if:** Remove the `List.copyOf` line in `Booking`. Predict what the caller can do after construction. *Change `names`, because the record holds the caller's list (run on JDK 25.0.3: the record showed the added element).*

**Trap:** "Records are immutable." Shallowly. A `List` or array component can still change unless you copy it.

**When not to:** JPA entities, classes that need inheritance, and objects with hidden state or a cached value.

**Pushback:** *Interviewer: "Records cannot have setters, which makes updates painful."* Reply: "Write a `withSeats(int)` method that returns a new record. For bulk edits, a builder."

**If you come from:** Kotlin `data class` and `sealed class`, C# `record` (since C# 9, which allows mutable properties), Scala case classes and sealed traits.

**Version line:** Records: Java 16 ([JEP 395](https://openjdk.org/jeps/395)). Sealed: Java 17 ([JEP 409](https://openjdk.org/jeps/409)). Record patterns and pattern switch: Java 21 ([JEP 440](https://openjdk.org/jeps/440), [JEP 441](https://openjdk.org/jeps/441)).

**Revise the basics:** [Advanced OOPs interview](03-dsa-and-interview/oops/04-advanced-oops-interview.md).

```quiz
Q: A record has a List component and no compact constructor. The caller adds to its own list afterwards. What does the record's accessor return?
- The list as it was at construction
+ The same list, now with the new element
- An immutable copy
- It throws UnsupportedOperationException
? The record stores the reference. Copy it in the compact constructor with List.copyOf.

Q: Why is a record a poor choice for a JPA entity?
- Records cannot have annotations
+ Entities need a no-argument constructor, mutable fields and a subclass proxy, and records give none of these
- Records cannot be serialised to JSON
- Records are slower
? Records fit DTOs, projections and values, not managed entities.

Q: From which Java version, without preview features, can the compiler check a pattern switch over a sealed interface for missing cases?
- 16
- 17
+ 21
- 25 only
? Sealed types are final in 17, but pattern matching for switch was a preview feature in 17 (JEP 406) and is final in 21 (JEP 441).

Q: A permitted subclass of a sealed interface declares none of final, sealed or non-sealed. What happens?
- It compiles, and defaults to final
+ Compile error: it must be final, sealed or non-sealed
- It compiles, and defaults to non-sealed
- It is allowed only for records
? The modifier forces you to say whether the branch is closed (final or sealed) or open (non-sealed).
```

---

## C29. Why design patterns, and why not just a constructor or an `if`?

**Spine:** A pattern is a known shape for a recurring change. Use one when that change is real, not because a catalogue lists it.

**Analogy:** A standard electrical socket: any appliance with the right plug works. **Breaks at:** building a socket for an appliance you will never unplug is waste.

### Level 1: Which patterns come up, and what problem does each solve?

<details>
<summary>Model answer, example, next question</summary>

**Say it:**

| Pattern | Instead of | Use when |
|---------|-----------|----------|
| Factory | `new` scattered in callers | The concrete class depends on input or config |
| Builder | A constructor with 8 parameters | Many optional fields |
| Strategy | An `if` per type | Algorithms vary and are chosen at run time |
| Decorator | Subclassing to add behaviour | Behaviour is stacked, such as buffering plus compression |
| Observer | Direct calls to every listener | Unknown number of listeners |

Factory Method and Abstract Factory are different. A factory method is one method that returns one product and lets a subclass or a config choose the class (`List.of(...)`, `Calendar.getInstance()`). An abstract factory is an interface that creates a family of related products that must match, such as a `UiFactory` with `createButton()` and `createCheckbox()` where a Windows factory returns only Windows widgets.

**Example (strategy with Spring):**

```java
interface FeeRule { boolean supports(String method); long fee(long amount); }
@Service class FeeService {
    private final List<FeeRule> rules;        // Spring injects every FeeRule bean
    FeeService(List<FeeRule> rules) { this.rules = rules; }
    long fee(String m, long a) { return rules.stream().filter(r -> r.supports(m)).findFirst().orElseThrow().fee(a); }
}
```

**Interviewer follows up:** "Why not just an `if`?"

</details>

### Level 2: When is the `if` better?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** With two cases that will not grow, an `if` or a `switch` is easier to read than an interface, two classes and wiring. A pattern pays when a new case is added often, by different people, or must be added without touching existing code. Decide by the change history: if the `if` chain was edited every sprint, switch to a strategy.

**Example:** `new BufferedInputStream(new FileInputStream(file))` and `new BufferedReader(new FileReader(file))` are decorators in the JDK: each wrapper has the same type as what it wraps and adds behaviour (buffering). You would not write `BufferedFileInputStream extends ...` for every combination. That is where the pattern removes a class explosion. `new InputStreamReader(in, UTF_8)` looks similar but is an adapter: it turns an `InputStream` (bytes) into a `Reader` (characters), so the type changes.

**Interviewer follows up:** "Singleton is a pattern. Why do people call it an anti-pattern?"

</details>

### Level 3: What does Spring already do, and what is wrong with a hand-made Singleton?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A GoF Singleton is one instance per class loader, reached through a static method, so it is global state with a hidden dependency that tests cannot replace. A Spring singleton bean is one per container, injected through the constructor, so a test can pass another instance. Spring also builds patterns for you: a factory (`BeanFactory`), proxies that are decorators (`@Transactional`), template methods (`JdbcTemplate`) and observer (`ApplicationEventPublisher`). If you write a hand-made singleton, an enum is the safe form ([C25](13-senior-lab/oops-why-language.md)).

**Production failure:** A singleton bean keeps a mutable field such as `private Order current;`. Two requests on two threads overwrite it, and one user sees another's order. Beans shared by threads must be stateless or thread-safe ([C30](13-senior-lab/oops-why-design.md)).

**Interviewer follows up:** "How would you wire without Spring?" *Constructor calls in a `main` or a small composition root: `new OrderService(new JdbcRepo(ds), new RazorpayGateway(http))`. That is the same dependency injection, done by hand.*

</details>

**What-if:** Add a new payment method to `FeeService`. Predict what you edit. *Nothing existing. Add a `FeeRule` bean.*

**Trap:** "I used five patterns in this project." Interviewers want the problem each one solved.

**When not to:** Two stable cases. A builder for a record with three fields.

**Pushback:** *Interviewer: "Patterns are over-engineering."* Reply: "They are when the change does not happen. I add them when the history shows the same edit again and again."

**If you come from:** In languages with first-class functions, a strategy is often just a function. In Java a lambda can implement a one-method strategy interface.

**Version line:** No version dependence. Lambdas as strategies: Java 8.

**Revise the basics:** [Design patterns](03-dsa-and-interview/oops/design-patterns.md).

```quiz
Q: When is a plain if better than a strategy?
- Never, patterns are always better
+ When there are two stable cases that are not expected to grow
- When the code runs in Spring
- When the cases need different dependencies
? A pattern pays when a case is added often. Otherwise it is indirection.

Q: What is the main difference between a GoF Singleton and a Spring singleton bean?
- A Spring bean is created per request
+ A Spring bean is one per container and is injected, so tests can replace it. A GoF Singleton is global and reached through a static method
- A GoF Singleton is thread-safe and a Spring bean is not
- There is no difference
? Injection makes the dependency visible and replaceable.

Q: Which JDK code is a decorator?
- Integer.valueOf
+ new BufferedReader(new FileReader(file))
- Collections.sort
- String.format
? BufferedReader wraps a Reader, is a Reader and adds buffering. InputStreamReader, by contrast, is an adapter from bytes to characters.
```

---

## C30. Why is thread safety an OOPs concern?

**Spine:** Objects own state. When one object is shared by many threads, as Spring singleton beans are, the object is responsible for keeping its state correct under concurrent calls.

**Analogy:** One shared whiteboard in an office versus each person's notebook. **Breaks at:** people see each other writing. Threads do not, and without a lock or a memory barrier they may not even see each other's finished writes.

### Level 1: What goes wrong with shared mutable state?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `count++` is three steps: read, add, write. Two threads can read the same value, and one update is lost. Run on JDK 25.0.3 with 4 threads doing 100,000 increments each: the plain counter came out below 400,000. The `synchronized` counter came out at exactly 400,000.

**Example:**

```java
static int raw;                                   // lost updates
static int safe; static synchronized void inc() { safe++; }   // one thread at a time
```

**Interviewer follows up:** "Is `volatile` enough instead of `synchronized`?"

</details>

### Level 2: What do `synchronized`, `volatile` and atomics each guarantee?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The Java Memory Model defines a *happens-before* relation ([JLS 17.4.5](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5)). If action A happens-before action B, then B sees everything A did. Releasing a lock happens-before the next acquire of the same lock, so `synchronized` gives mutual exclusion plus visibility. A write to a `volatile` variable happens-before every later read of that variable, and this covers all the writes the thread made before the volatile write, not only the one variable. So `volatile` gives visibility and ordering, but it does not make a compound action atomic: `volatile int count; count++` still loses updates. `AtomicInteger.incrementAndGet()` uses a compare-and-set instruction, so it is atomic without a lock. If the compare fails because another thread changed the value, the call reads again and retries, so under heavy contention on one counter many threads spin. `LongAdder` spreads the updates over several cells and sums them on read, which is faster for a hot counter (but its sum is not an atomic snapshot). A concurrent collection protects each call, not a sequence of calls: `if (!map.containsKey(k)) map.put(k, v)` on a `ConcurrentHashMap` can still insert twice. Use the single atomic call `putIfAbsent`, `computeIfAbsent` or `merge`.

**How `ConcurrentHashMap` stays safe (Java 8 and later, documented behaviour):** It does not lock the whole map. A put into an empty bin uses a CAS. A put into a non-empty bin locks only that bin's first node with `synchronized`, so writers to different bins do not block each other. Reads take no lock: the table and node values are read with volatile semantics. Java 7 used a fixed number of locked segments instead. `Collections.synchronizedMap` takes one lock for every call, so all threads queue on it. `ConcurrentHashMap` rejects `null` keys and values, because a `null` from `get` could not tell "absent" from "mapped to null" when another thread may change the map between two calls. `size()` and iteration are weakly consistent: they reflect some recent state, and iteration never throws `ConcurrentModificationException`. Keep the `computeIfAbsent` function short and never update the same map from inside it, because it runs while the bin is locked.

**Example (run on JDK 25.0.3): eight threads try to reserve seat 7 at once**

```java
Map<String, Integer> seats = new ConcurrentHashMap<>();

// Wrong: two separate calls, so another thread can act between them
if (!seats.containsKey("seat-7")) {
    createBooking();                 // counted how often this ran
    seats.put("seat-7", userId);
}
// one run: createBooking() ran 8 times for one seat

// Right: one atomic call
seats.computeIfAbsent("seat-7", k -> createBooking());
// createBooking() ran 1 time
```

Counting with `merge`, for example payments per method from many threads:

```java
Map<String, Integer> counts = new ConcurrentHashMap<>();
for (String m : List.of("upi", "card", "upi", "upi", "card", "wallet"))
    pool.submit(() -> counts.merge(m, 1, Integer::sum));   // read, add and write as one step
// after the pool finishes: {card=2, upi=3, wallet=1}

counts.put("k", null);   // NullPointerException: null values are rejected
```

Each call on its own is thread-safe, but `containsKey` followed by `put` is two calls, and another thread can run between them. The atomic methods do the check and the write under the bin's lock. The simplest safe object is immutable: all fields `final`, so it can be shared freely ([C11](13-senior-lab/oops-why-contracts.md)).

**Example (safe publication, run on JDK 25.0.3):**

```java
static int data;
static volatile boolean ready;
// Thread A: data = 42; ready = true;
// Thread B: while (!ready) { }  System.out.println(data);   // prints 42
```

Thread B sees `ready == true`, so it also sees `data == 42`, although `data` is not volatile. Without `volatile` on `ready`, B may spin forever or print 0, because the compiler or the CPU may cache or reorder the writes. Safe ways to hand an object to another thread are: a `volatile` field, a `final` field, a lock, a concurrent collection, or a static initialiser.

**Double-checked locking** is the classic case. The lazy singleton below is correct only because `inst` is `volatile`. Without it, another thread can see a non-null `inst` before the constructor's writes are visible, and then use a half-built object (the Java 5 memory model fixed `volatile` for this use).

```java
private static volatile Lazy inst;
static Lazy get() {
    Lazy l = inst;
    if (l == null) {
        synchronized (Lazy.class) { l = inst; if (l == null) inst = l = new Lazy(); }
    }
    return l;
}
```

A `volatile boolean running` flag to stop a worker thread is correct. A `volatile` counter is not.

**Interviewer follows up:** "How does this show up in Spring, and what changed with virtual threads?"

</details>

### Level 3: Spring beans and virtual threads

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A Spring bean is a singleton by default, so every request thread calls the same object. Fields must be final dependencies or thread-safe structures, never per-request data. Per-request data goes in method parameters and locals, or a request-scoped bean. With virtual threads (Java 21), a blocking call inside `synchronized` pinned the carrier thread in Java 21 to 23, which could exhaust the small carrier pool. Java 24 ([JEP 491](https://openjdk.org/jeps/491)) removed that pinning for `synchronized`. On 21 to 23, prefer `ReentrantLock` around blocking I/O.

**Production failure:** A `@Service` keeps `private SimpleDateFormat fmt` or `private Map<String, X> cache = new HashMap<>()`. Under load, dates are wrong or a `HashMap` resize corrupts its structure. Use `DateTimeFormatter` and `ConcurrentHashMap`.

**Interviewer follows up:** "What is a deadlock and how do you find it?" *Two threads each hold a lock the other needs. A thread dump (`jstack` or `jcmd <pid> Thread.print`) reports "Found one Java-level deadlock". Prevent it with a fixed lock order. More in [Concurrency deep dive](03-dsa-and-interview/concepts/concurrency-deep-dive.md).*

</details>

**What-if:** Replace `synchronized void inc()` with `AtomicInteger.incrementAndGet()`. Predict the result. *Exactly 400,000, without a lock.*

**Trap:** "`volatile` makes it thread-safe." It makes single reads and writes visible and ordered. It does not make `count++` or check-then-act atomic. For why threads and locks exist at all, and `ReentrantLock`, `wait` and `notify`, see [C35](13-senior-lab/oops-why-memory-threads.md).

**When not to:** Do not add `synchronized` to every method "to be safe". It serialises the bean and still fails for compound operations across calls.

**Pushback:** *Interviewer: "Just make the bean prototype-scoped."* Reply: "A prototype injected into a singleton is created once. Making beans stateless is simpler and has no lifecycle surprises."

**If you come from:** Node.js runs your JavaScript on one thread, so this class of bug is rarer. Python has the GIL, but `+=` is still not atomic across threads. C# has `lock` and `Interlocked`, the same ideas.

**Version line:** `java.util.concurrent`: Java 5. Virtual threads: Java 21 ([JEP 444](https://openjdk.org/jeps/444)). `synchronized` no longer pins: Java 24 (JEP 491).

**Revise the basics:** [Multithreading](03-dsa-and-interview/oops/03-multithreading.md), [Multithreading tricks](03-dsa-and-interview/oops/multithreading-tricks.md).

```quiz
Q: Four threads each run count++ 100,000 times on a shared volatile int. What is the final value?
- Exactly 400,000, because volatile makes it safe
+ Usually less than 400,000, because ++ is not atomic
- Exactly 100,000
- A compile error
? volatile gives visibility, not atomicity. Use AtomicInteger or a lock.

Q: Thread A runs data = 42 (plain int) and then ready = true (volatile boolean). Thread B reads ready as true. What does B read from data?
- Possibly 0, because data is not volatile
+ 42, because the volatile write happens-before the read that sees it, and that covers the earlier write to data
- Always 0 until B takes a lock
- It depends only on the CPU
? A volatile write/read pair creates a happens-before edge for everything the writer did before it.

Q: Why must the instance field in double-checked locking be volatile?
- To make the synchronized block faster
+ Without it, another thread can see a non-null reference before the constructor's writes are visible
- Static fields are not visible to other threads
- To stop the JIT from inlining get()
? volatile orders the construction before the publication of the reference.

Q: Why must a Spring singleton bean not keep per-request data in a field?
- Fields are reset after every request
+ All request threads share the same bean instance, so they overwrite each other's data
- Spring makes fields final automatically
- Fields are stored in the session
? Keep per-request data in parameters and locals.

Q: On which Java version did a blocking call inside synchronized stop pinning a virtual thread's carrier?
- 21
- 23
+ 24
- It still pins on 25
? JEP 491 (Java 24) lets virtual threads unmount while holding a monitor.
```

---

## C31. Why are `clone` and `finalize` avoided?

**Spine:** Both bypass the normal object life cycle: `clone` creates an object without a constructor, and `finalize` runs at an unknown time or never. Use copy constructors and try-with-resources.

**Analogy:** A photocopy of a contract that skips the signing step, and a promise to clean up "some day". **Breaks at:** a photocopy is at least complete. `clone` copies references, so both copies share the same inner objects.

### Level 1: What is wrong with `clone`?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `Object.clone` is protected, works only if the class implements the empty `Cloneable` marker, throws a checked `CloneNotSupportedException`, and makes a shallow copy without running a constructor. So validation is skipped and mutable fields are shared between the original and the copy. `final` fields cannot be reassigned to deep-copy them.

**Example:**

```java
record Order(String id, List<String> items) {
    Order copy() { return new Order(id, new ArrayList<>(items)); }   // explicit, runs validation
}
```

**Interviewer follows up:** "Then why do arrays use `clone()`?"

</details>

### Level 2: Where is `clone` acceptable, and what replaces it?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `array.clone()` is fine: it is public for arrays, returns the right type and makes a shallow copy of the elements, which is all an array of primitives or immutable objects needs. For your own classes use a copy constructor (`new Order(other)`) or a static factory (`Order.copyOf(other)`), which run the constructor and let you choose deep or shallow per field. `List.copyOf` and `Map.copyOf` (Java 10) give immutable copies of collections.

**Example:** `int[] b = a.clone();` is correct. `Order o2 = (Order) o1.clone();` shares `items` with `o1`.

**Interviewer follows up:** "And `finalize`?"

</details>

### Level 3: Why was `finalize` deprecated, and what replaces it?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The GC may run `finalize` late, in an unknown thread, or never, so it cannot close files or connections reliably. An object with a finaliser takes at least two GC cycles to reclaim, and a finaliser can resurrect `this` by storing it somewhere. It was deprecated in Java 9 and deprecated for removal in Java 18 ([JEP 421](https://openjdk.org/jeps/421)). Use try-with-resources for deterministic cleanup, and `java.lang.ref.Cleaner` (Java 9) as a safety net for native resources.

**Why `Cleaner` is safer than `finalize`:** You register a cleaning action with `cleaner.register(obj, action)`. The action runs when `obj` becomes phantom reachable, so it cannot resurrect the object (a phantom reference never returns its referent). The action must not hold a reference to `obj`, or `obj` would never become unreachable. It runs on the cleaner's own daemon thread, so one slow action does not block the finalizer thread, and an exception in it is ignored. Also, you can call the returned `Cleanable.clean()` yourself from `close()`, and it runs the action at most once. Run on JDK 25.0.3: a registered action printed "cleaned" after the object was dropped and `System.gc()` ran. Like `finalize`, it still gives no promise about when, so it is a backup and not the main path.

**Production failure:** A pool of file handles relies on `finalize` to close them. Under low GC pressure the finalisers do not run, and the process hits "Too many open files".

**Interviewer follows up:** "Which `Object` methods do you override in practice?" *`equals`, `hashCode` and `toString`. Never `finalize`, and rarely `clone`.*

</details>

**What-if:** Change `copy()` to return `new Order(id, items)`. Predict the effect of `copy.items().add("x")` on the original. *If `items` is mutable, the original changes too, because both share the list.*

**Trap:** "`clone` gives a deep copy." It is shallow unless you override it to copy each field.

**When not to:** Do not implement `Cloneable` in new code. Do not use `Cleaner` instead of try-with-resources, only as a backup.

**Pushback:** *Interviewer: "Copy constructors are boilerplate."* Reply: "A record copy is one line, and it runs validation, which `clone` skips."

**If you come from:** C# `ICloneable` has the same deep-or-shallow ambiguity and is discouraged. C# `IDisposable` with `using` matches try-with-resources. Python `__del__` has the same problems as `finalize`.

**Version line:** `finalize` deprecated: Java 9. Deprecated for removal: Java 18 (JEP 421). `Cleaner`: Java 9.

**Revise the basics:** [Object and memory](03-dsa-and-interview/oops/object-memory.md).

```quiz
Q: What does Object.clone() give for a class that implements Cloneable and holds a List field?
- A deep copy with a new List
+ A shallow copy that shares the same List, created without calling a constructor
- A compile error, because clone is final
- A new object with an empty List
? Override with explicit copying, or better, use a copy constructor.

Q: Why is finalize unsuitable for closing a file?
- It runs too often
+ The GC decides when, or whether, it runs, so the file may stay open indefinitely
- It cannot access fields
- It is only called for arrays
? Use try-with-resources for deterministic cleanup.

Q: Which is a correct use of clone in modern code?
+ int[] copy = original.clone();
- Implementing Cloneable on a JPA entity
- Using clone to deep-copy a graph of objects
- Overriding finalize to call clone
? Array clone is public, typed and shallow, which is right for primitives.
```
