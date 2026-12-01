# Concurrency deep dive

**Level:** SDE-2 / SDE-3
**Related:** [Java memory model](03-dsa-and-interview/concepts/java-memory-model.md) | [Multithreading tricks](03-dsa-and-interview/oops/multithreading-tricks.md) | [Multithreading Q&A](03-dsa-and-interview/oops/03-multithreading.md)

---

## 1. ConcurrentHashMap
**Java 8+ design**
- Array of buckets. Each bucket is a linked list that becomes a red-black tree at 8 nodes (and table size >= 64).
- Empty bucket: insert with **CAS**, no lock.
- Non-empty bucket: `synchronized` on the **first node of that bucket** only. So the lock granularity is one bucket.
- Reads are lock-free (`volatile` fields).
- Resizing is cooperative: other threads that touch the map help transfer buckets.
- Size is tracked with striped counters (like `LongAdder`), so `size()` is an estimate under concurrent updates.
- No `null` keys or values. `null` would make `get() == null` ambiguous between absent and mapped to null.
- Java 7 used segments (default 16) with `ReentrantLock` per segment.

**Compound operations must be atomic methods**
```java
// WRONG: check-then-act race
if (!map.containsKey(k)) map.put(k, v);

// RIGHT
map.putIfAbsent(k, v);
map.computeIfAbsent(k, key -> load(key));        // keep the function short, don't touch the map inside
map.merge(word, 1, Integer::sum);                // word count
```

| Collection | Thread-safe how | Note |
|------------|----------------|------|
| `Hashtable`, `Collections.synchronizedMap` | One lock for everything | Slow, iteration still needs manual locking |
| `ConcurrentHashMap` | CAS + bucket locks | Default choice |
| `CopyOnWriteArrayList` | Copies array on every write | Read-heavy, rare writes |
| `ConcurrentLinkedQueue` | CAS, unbounded | Non-blocking |
| `LinkedBlockingQueue`, `ArrayBlockingQueue` | Locks, blocking `put/take` | Producer-consumer |
| `ConcurrentSkipListMap` | Lock-free sorted map | Concurrent sorted access |

## 2. Locks
```java
ReentrantLock lock = new ReentrantLock(true);    // true = fair
lock.lock();
try { /* critical section */ }
finally { lock.unlock(); }                       // always in finally

if (lock.tryLock(500, TimeUnit.MILLISECONDS)) { ... }   // avoid waiting forever
lock.lockInterruptibly();
```
| | `synchronized` | `ReentrantLock` |
|--|----------------|-----------------|
| Release | Automatic | Manual in `finally` |
| Try / timeout | No | Yes |
| Interruptible wait | No | Yes |
| Fairness | No | Optional |
| Multiple conditions | One wait-set | Many `Condition`s |

- `ReadWriteLock`: many readers or one writer. `StampedLock` adds optimistic reads.
- `Semaphore`: limit N concurrent users of a resource.
- `CountDownLatch`: wait until N events happen (one use).
- `CyclicBarrier`: N threads wait for each other, reusable.
- `Phaser`: dynamic phases.

## 3. Thread pools
```java
ThreadPoolExecutor pool = new ThreadPoolExecutor(
    4,                                 // corePoolSize
    8,                                 // maximumPoolSize
    60, TimeUnit.SECONDS,              // keep-alive for threads above core
    new ArrayBlockingQueue<>(100),     // bounded queue
    new ThreadFactoryBuilder().setNameFormat("orders-%d").build(),
    new ThreadPoolExecutor.CallerRunsPolicy());   // rejection policy
```
**Order of events when a task is submitted**
1. Fewer than core threads running: start a new thread.
2. Otherwise put the task in the queue.
3. Queue full and below max: start an extra thread.
4. Queue full and at max: apply the rejection policy.

Common traps:
- `Executors.newFixedThreadPool` uses an **unbounded** queue: out of memory under load.
- `Executors.newCachedThreadPool` has unbounded threads: can create thousands.
- With an unbounded queue, `maximumPoolSize` is never used.
- Always name threads and always bound the queue.
- Rejection policies: `AbortPolicy` (throws), `CallerRunsPolicy` (back-pressure), `DiscardPolicy`, `DiscardOldestPolicy`.

**Sizing**
- CPU-bound: threads ~ number of cores (+1).
- I/O-bound: threads ~ cores * (1 + wait time / compute time). Measure.

## 4. CompletableFuture
```java
CompletableFuture<User> userF   = CompletableFuture.supplyAsync(() -> userClient.get(id), ioPool);
CompletableFuture<List<Order>> ordersF = CompletableFuture.supplyAsync(() -> orderClient.list(id), ioPool);

CompletableFuture<Profile> profile = userF
    .thenCombine(ordersF, Profile::new)                 // wait for both
    .exceptionally(ex -> Profile.empty())               // fallback
    .orTimeout(2, TimeUnit.SECONDS);                    // Java 9+

CompletableFuture.allOf(f1, f2, f3).join();             // wait for all
CompletableFuture.anyOf(f1, f2).join();                 // first result
```
- `thenApply` transforms a value. `thenCompose` flattens a future returning a future (like `flatMap`). `thenAccept` consumes.
- The `*Async` variants run on another thread.
- Without an executor argument it uses `ForkJoinPool.commonPool()`. For blocking I/O pass your own pool, or you starve the common pool.
- `get()` blocks and throws checked exceptions. `join()` throws unchecked.
- `handle((value, ex) -> ...)` sees both outcomes. `whenComplete` observes without changing the result.

## 5. Deadlock
Four conditions: mutual exclusion, hold and wait, no preemption, circular wait. Break one.
```java
// Thread A: lock(a) then lock(b)    Thread B: lock(b) then lock(a)   -> deadlock
```
Fixes:
- Always acquire locks in a **global order** (for example by account id).
- Use `tryLock` with a timeout and back off.
- Hold fewer locks, for less time. Prefer immutable data and message passing.

Detect: `jstack <pid>` prints "Found one Java-level deadlock". `jcmd <pid> Thread.print`, VisualVM, or `ThreadMXBean.findDeadlockedThreads()`.

Related: **livelock** (threads keep reacting to each other, no progress), **starvation** (a thread never gets the lock, often because of unfair locks or priorities).

## 6. Producer-consumer
```java
BlockingQueue<Task> q = new ArrayBlockingQueue<>(100);
// producer
q.put(task);                // blocks when full: natural back-pressure
// consumer
Task t = q.take();          // blocks when empty
```
Shutdown pattern: send a poison pill, or use `ExecutorService.shutdown()` then `awaitTermination()`, then `shutdownNow()`.

## 7. ThreadLocal
Per-thread value (request id, user context, `SimpleDateFormat`).
- In pools threads are reused, so always `remove()` in `finally` or you leak and leak data between requests.
- Does not propagate to child threads unless `InheritableThreadLocal`, and that does not work well with pools.
- With virtual threads, prefer scoped values (preview) or pass the context explicitly.

## 8. Virtual threads (Java 21)
See [Modern Java 17 to 21](03-dsa-and-interview/concepts/modern-java-17-21.md). Short version: cheap threads managed by the JVM, ideal for blocking I/O, not for CPU-bound work.

## 9. Interview answers
**Q: How does `ConcurrentHashMap` stay thread-safe without locking the whole map?**
CAS for empty buckets, `synchronized` on the head node of a bucket for others, volatile reads, cooperative resize.

**Q: `synchronized` vs `ReentrantLock`?**
Same mutual exclusion. `ReentrantLock` adds `tryLock`, timeouts, interruptibility, fairness and multiple conditions, but must be unlocked in `finally`.

**Q: What happens when a `ThreadPoolExecutor` queue is full?**
New threads up to max, then the rejection policy runs.

**Q: How do you stop two threads from doing a check-then-act race?**
Make it one atomic operation: `computeIfAbsent`, `AtomicReference.compareAndSet`, a lock, or a DB unique constraint when it spans processes.

**Q: How do you debug a hung service?**
Take 3 thread dumps a few seconds apart (`jstack`). Look for threads BLOCKED on the same monitor, deadlock report, and pools where all threads wait on I/O.

**Q: What is thread safety for a Spring singleton service?**
It is shared by all requests. Keep it stateless, or keep state in thread-safe types. Never store request data in fields.

## 10. Code to write once from memory
- Producer-consumer with `BlockingQueue`.
- Two threads printing odd and even numbers with `wait/notify`.
- Thread-safe LRU cache with `ReentrantLock` or `ConcurrentHashMap` + `LinkedHashMap`.
- Deadlock demo and its fix with lock ordering.
- Parallel API calls with `CompletableFuture.allOf` and timeout.
