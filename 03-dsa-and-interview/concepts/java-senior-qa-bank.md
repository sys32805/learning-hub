# Senior Java Q&A bank (rapid fire)

**Level:** SDE-2 / SDE-3
Answer each in 30 to 60 seconds, out loud. Pages: [JVM](03-dsa-and-interview/concepts/jvm-internals.md) | [GC](03-dsa-and-interview/concepts/garbage-collection.md) | [JMM](03-dsa-and-interview/concepts/java-memory-model.md) | [Concurrency](03-dsa-and-interview/concepts/concurrency-deep-dive.md) | [Modern Java](03-dsa-and-interview/concepts/modern-java-17-21.md) | [Collections](03-dsa-and-interview/concepts/collections.md)

---

## Collections
1. **How does `HashMap` work internally?** Array of buckets, index = `(n-1) & hash(key)`. Collisions form a linked list, converted to a red-black tree at 8 entries in a bucket (table >= 64). Resize at load factor 0.75, doubling capacity.
2. **What if `hashCode` is constant?** Everything lands in one bucket. Lookups degrade to O(n), or O(log n) with treeification if keys are `Comparable`.
3. **Why must keys be immutable?** A changed `hashCode` makes the entry unreachable in its old bucket.
4. **`equals` and `hashCode` contract?** Equal objects must have equal hash codes. The reverse is not required.
5. **`HashMap` vs `ConcurrentHashMap` vs `Hashtable`?** Not thread-safe; bucket-level CAS/locks; one global lock.
6. **Fail-fast vs fail-safe iterators?** Fail-fast (`ArrayList`, `HashMap`) throw `ConcurrentModificationException` using `modCount`. Concurrent collections give weakly consistent snapshots.
7. **`ArrayList` vs `LinkedList`?** Array gives O(1) random access and cache locality. Linked list is O(1) insert only when you already hold the node. In practice `ArrayList` wins almost always.
8. **`TreeMap` vs `HashMap` vs `LinkedHashMap`?** Sorted O(log n); unordered O(1); insertion or access order O(1) (access order gives an LRU cache).
9. **`PriorityQueue` internals?** Binary min-heap in an array. `offer/poll` O(log n), `peek` O(1). Iteration order is not sorted.
10. **`Comparable` vs `Comparator`?** Natural ordering inside the class vs external ordering strategy.

## Strings, immutability, memory
11. **Why is `String` immutable?** String pool sharing, cached hash, thread safety, safe as map keys, security (class names, paths).
12. **`==` vs `equals` on strings, `intern()`?** `==` compares references. `intern()` returns the pooled instance.
13. **`StringBuilder` vs `StringBuffer`?** Same API; buffer is synchronized and rarely needed.
14. **Stack vs heap?** Stack: per-thread frames with locals and references. Heap: shared objects. Metaspace: class metadata.
15. **How to make a class immutable?** `final` class, `private final` fields, no setters, defensive copies in and out, no `this` escape.

## Java 8 and later
16. **Intermediate vs terminal stream operations?** Intermediate are lazy and return a stream. Nothing runs until a terminal op.
17. **`map` vs `flatMap`?** One-to-one vs one-to-many then flatten.
18. **`Optional` misuse?** Not for fields or parameters. Don't call `get()` without checking. Prefer `orElseGet`, `map`, `ifPresent`.
19. **When does a parallel stream hurt?** Small data, blocking I/O, shared mutable state, ordered/boxing-heavy work. It uses the common pool.
20. **Functional interface?** An interface with one abstract method. Examples: `Function`, `Predicate`, `Supplier`, `Consumer`.

## Concurrency
21. **`volatile` vs `synchronized` vs `Atomic*`?** See [JMM](03-dsa-and-interview/concepts/java-memory-model.md).
22. **Runnable vs Callable?** `Callable` returns a value and can throw a checked exception.
23. **`wait()` vs `sleep()`?** `wait` releases the monitor and needs to be in `synchronized`. `sleep` keeps locks.
24. **Why does `wait()` sit in a `while` loop?** Spurious wakeups and changed conditions.
25. **How to size a thread pool?** CPU-bound ~ cores. I/O-bound ~ cores * (1 + wait/compute). Bounded queue always.
26. **What is a race condition vs a data race?** Race condition: outcome depends on timing. Data race: unsynchronised conflicting accesses.

## Exceptions and design
27. **Checked vs unchecked?** Checked must be declared or handled (recoverable). Unchecked are programming errors or unrecoverable. Spring prefers unchecked.
28. **Does `finally` always run?** Except `System.exit`, JVM crash, or an infinite loop before it. A `return` in `finally` swallows exceptions.
29. **Try-with-resources?** Closes `AutoCloseable` in reverse order. Suppressed exceptions are attached.
30. **Singleton ways?** Enum singleton (best), holder idiom, double-checked locking with `volatile`.
31. **`Serializable` and `serialVersionUID`?** Version check for deserialisation. Mark secrets `transient`. Prefer JSON.
32. **Shallow vs deep copy? `clone` problems?** Prefer copy constructors.

## JVM
33. **What is JIT?** Hot methods are compiled to native code at run time (C1 then C2). Warm-up matters for benchmarks.
34. **ClassLoader hierarchy?** Bootstrap, Platform (was Extension), Application. Parent-first delegation.
35. **`OutOfMemoryError` types?** Heap space, Metaspace, GC overhead, native thread, direct buffer.
36. **`StackOverflowError`?** Deep or infinite recursion. Fix the base case or use iteration, or raise `-Xss` as a last resort.
37. **How do you find a memory leak?** Heap dump with MAT, dominator tree, path to GC roots.
38. **Reflection and dynamic proxy?** JDK proxy needs an interface, CGLIB subclasses the class. Spring AOP uses both.

## Scenario questions
39. **A service gets slower over a day.** Check heap trend and GC logs, thread count, connection pool leaks, unbounded caches, and DB slow queries.
40. **CPU at 100%.** `top -H` for the thread id, convert to hex, match in `jstack`. Usually a busy loop, regex backtracking, or GC thrash.
41. **Requests hang.** Thread dumps for deadlocks or all threads waiting on one downstream. Check pool and timeout settings.
42. **How would you make this code thread-safe?** Prefer immutability, then confinement, then concurrent collections, then locks.
