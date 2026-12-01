# Modern Java: 9 to 21

**Level:** SDE-2 / SDE-3
**Related:** [Java 8](03-dsa-and-interview/concepts/java8.md) | [Concurrency deep dive](03-dsa-and-interview/concepts/concurrency-deep-dive.md)

LTS releases: 8, 11, 17, 21. Most companies run 17 or 21 now. Spring Boot 3 requires Java 17+.

---

## 1. Records (Java 16)
Immutable data carrier. The compiler generates the constructor, accessors (`name()`, not `getName()`), `equals`, `hashCode` and `toString`.
```java
public record Point(int x, int y) {
    public Point {                       // compact constructor: validation
        if (x < 0) throw new IllegalArgumentException("x");
    }
    static Point origin() { return new Point(0, 0); }
}
```
- Fields are `final`. A record is implicitly `final` and cannot extend a class, but can implement interfaces.
- Good for DTOs, map keys, value objects. Not for JPA entities (needs a no-arg constructor and mutability).
- Jackson and Spring support records as request/response bodies.

## 2. Sealed classes (Java 17)
Restrict which classes can extend a type.
```java
public sealed interface Shape permits Circle, Square, Rect {}
public record Circle(double r) implements Shape {}
public record Square(double s) implements Shape {}
public final class Rect implements Shape { }
```
Permitted subclasses must be `final`, `sealed` or `non-sealed`. Gives the compiler a closed hierarchy, so `switch` can be exhaustive without `default`.

## 3. Pattern matching
```java
// instanceof pattern (Java 16)
if (obj instanceof String s && s.length() > 3) { use(s); }

// switch patterns (Java 21)
String describe(Shape sh) {
    return switch (sh) {
        case Circle c  -> "circle " + c.r();
        case Square s  -> "square " + s.s();
        case Rect r    -> "rect";
    };                                   // exhaustive: no default needed for sealed types
}

// record patterns (Java 21)
if (o instanceof Point(int x, int y)) { ... }
```
Guards: `case Integer i when i > 10 -> ...`.

## 4. Switch expressions (Java 14)
```java
int days = switch (month) {
    case FEB -> 28;
    case APR, JUN, SEP, NOV -> 30;
    default -> 31;
};
```
No fall-through with `->`. It returns a value. Use `yield` inside a block.

## 5. Text blocks (Java 15)
```java
String json = """
    {"name": "Asha", "age": 30}
    """;
```

## 6. `var` (Java 10)
Local variable type inference. Still statically typed. Not for fields or method parameters. Use when the type is obvious from the right side.

## 7. Collection and Stream additions
```java
List.of(1, 2, 3);  Set.of("a");  Map.of("k", 1);      // immutable, no nulls (Java 9)
List.copyOf(list);
stream.toList();                                       // unmodifiable list (Java 16)
stream.takeWhile(x -> x < 5);  stream.dropWhile(...);  // Java 9
Optional.ofNullable(x).or(() -> other);  opt.ifPresentOrElse(a, b);  opt.isEmpty();
list.getFirst();  list.getLast();  list.reversed();    // SequencedCollection (Java 21)
```
`stream.toList()` vs `Collectors.toList()`: the first is unmodifiable and allows nulls, the second returns a mutable `ArrayList` (not guaranteed).

## 8. HttpClient (Java 11)
Standard async-capable client, replaces `HttpURLConnection` for most use.
```java
HttpClient c = HttpClient.newHttpClient();
HttpResponse<String> r = c.send(
    HttpRequest.newBuilder(URI.create(url)).GET().build(),
    HttpResponse.BodyHandlers.ofString());
```

## 9. Virtual threads (Java 21)
- Lightweight threads scheduled by the JVM onto a small pool of carrier (platform) threads.
- When a virtual thread blocks on I/O, it **unmounts**, and the carrier runs another virtual thread.
- You can run hundreds of thousands. Write simple blocking code instead of reactive code.
```java
try (var ex = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 10_000; i++) ex.submit(() -> callRemoteService());
}
Thread.ofVirtual().start(() -> work());
```
Spring Boot 3.2+: `spring.threads.virtual.enabled=true` runs request handling on virtual threads.

Rules:
- Do **not** pool them. Create one per task.
- They help I/O-bound work. They do nothing for CPU-bound work.
- **Pinning:** blocking inside `synchronized` (before Java 24) or in native code pins the carrier thread. Prefer `ReentrantLock` in hot paths.
- Limit concurrency to downstream systems with a `Semaphore`, because the thread count no longer limits it for you.
- `ThreadLocal` works but is costly at huge counts.

## 10. Other things worth one line
- **Module system (9):** `module-info.java`, mostly relevant for JDK internals.
- **Structured concurrency, scoped values (21, preview):** treat a group of subtasks as one unit.
- **Garbage collectors:** G1 default, ZGC generational in 21.
- **Helpful `NullPointerException` messages (14):** tells which variable was null.
- **`Stream.mapMulti`, `Collectors.teeing` (12):** two collectors, merge results.

## 11. Interview answers
**Q: Record vs Lombok `@Value`?**
A record is a language feature with no library dependency, generated accessors without `get` prefix, and no inheritance. Lombok offers more options (builders, mutability).

**Q: Why sealed classes?**
They model a closed set of types, enabling exhaustive pattern `switch` and safer domain models.

**Q: Virtual threads vs reactive (WebFlux)?**
Virtual threads keep the thread-per-request style and blocking code, with similar scalability for I/O-bound services. Reactive gives back-pressure and streaming operators but harder code and debugging.

**Q: Are virtual threads faster?**
Not per task. They allow far more concurrent blocking tasks with little memory, so throughput improves when work is I/O-bound.

**Q: What does `var` do to type safety?**
Nothing. The compiler infers the type at compile time.
