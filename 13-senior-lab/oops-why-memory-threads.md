# Why: JVM memory and GC, threads, locks and executors

Part of [OOPs, three levels of why](13-senior-lab/oops-why.md). Code on this page was compiled and run on JDK 25.0.3 unless marked otherwise. Where behaviour depends on the Java version, the version is named. The memory-model rules behind `volatile` and safe publication are in [C30](13-senior-lab/oops-why-design.md).

---

## C34. Why does the JVM have a stack, a heap and a garbage collector?

**Spine:** Method calls keep their local variables on a per-thread stack that is freed on return. Objects live on the shared heap and are freed by the garbage collector when no chain of references from a GC root reaches them. A memory leak in Java is an object that is still reachable but no longer needed.

**Analogy:** A cleaner who removes every piece of furniture that is not tied by a rope to the front door. The ropes are references. **Breaks at:** the cleaner arrives when the JVM decides, not when you stop using the furniture, and two chairs tied only to each other are still removed.

### Level 1: Where do variables and objects live, and why two areas?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Each thread has its own stack. Every method call pushes a frame holding the local primitives and the references. When the method returns, the frame is popped and its space is reused at once, with no collector involved. Every object lives on the heap, which all threads share. The heap exists because an object often outlives the method that created it, for example when you put it in a list or a field. The class metadata (method code, constants) is in Metaspace, which replaced PermGen in Java 8. A `static` field belongs to the class, but an object it refers to is on the heap and stays reachable while the class is loaded. The string pool is on the heap too (it moved there from PermGen in Java 7), so pooled strings are collected like other objects. The two failures are different: `StackOverflowError` means one thread's stack is full, usually from recursion with no end. `OutOfMemoryError: Java heap space` means the shared heap is full of reachable objects.

**Example (a food order):**

```java
Order place(int itemId) {          // frame pushed
    int qty = 2;                   // primitive: on the stack
    Order o = new Order(itemId, qty);   // 'o' (a reference) on the stack, the Order object on the heap
    repo.save(o);                  // the repository keeps the reference, so the object outlives this frame
    return o;
}                                  // frame popped: 'qty' and 'o' are gone, the Order object stays
```

The JIT can skip the heap allocation when escape analysis proves an object never leaves the method (scalar replacement), so "every `new` is a heap object" is the rule in the language and not always the machine code.

**Interviewer follows up:** "How does the GC know an object is garbage? Does it count references?"

</details>

### Level 2: How does the GC decide, and does a reference cycle leak?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** HotSpot does not count references. It marks everything reachable from the GC roots (local variables on thread stacks, static fields, active threads, JNI references) and treats the rest as garbage. So a cycle that nothing outside points to is collected. This is the difference from reference counting, where a cycle never reaches zero.

**Why the heap has a young and an old generation:** Most objects die soon after they are created (the weak generational hypothesis: a request object, a temporary list). The collector keeps new objects in a young area and collects only that area often (a minor collection). That is cheap because few objects there are alive: survivors are copied out and the rest of the area is reused whole, which also removes fragmentation. Objects that survive several minor collections are promoted to the old area, which is collected less often (a full or mixed collection) and costs more. Some phases must stop all application threads so that references do not change while the collector reads them. That is a stop-the-world pause, and modern collectors (G1, ZGC) work to keep it short.

**Example (run on JDK 25.0.3):** Two `Node` objects that point to each other, with the only outside references set to `null`, were collected: a `WeakReference` to one of them was cleared after `System.gc()`. When a second local variable still held a different object, its `WeakReference` stayed set. `System.gc()` is a request, so a test like this is a demonstration and not something to rely on in production code.

```java
Node x = new Node(), y = new Node();
x.other = y; y.other = x;                        // cycle
WeakReference<Node> w = new WeakReference<>(x);
x = null; y = null;                              // no root reaches the cycle
System.gc();                                     // w.get() is null afterwards
```

**Interviewer follows up:** "Then how can a Java program leak memory?"

</details>

### Level 3: What does a Java leak look like, and how do you find it?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A leak is a reachable object nobody needs. The usual causes are a `static` map used as a cache that never evicts, a `ThreadLocal` set on a pooled thread and never removed (the thread lives for the life of the pool, so its value does too), and listeners that are registered and never removed. The symptom is old-generation usage that rises after every full collection, followed by `OutOfMemoryError: Java heap space`. The `ThreadLocal` case has a detail interviewers ask about: each thread holds a `ThreadLocalMap` whose keys are weak references to the `ThreadLocal`, but whose values are strong references. When the `ThreadLocal` object is gone, the key becomes null, yet the value stays reachable from the thread. The map removes such stale entries only when it is used again on that thread (a later `get`, `set` or `remove`), so on a pooled thread that no longer touches it, the value can stay for a long time. Call `remove()` in a `finally` block. Evidence: take a heap dump (`jcmd <pid> GC.heap_dump file.hprof`), open it in Eclipse MAT, and look at the dominator tree for the largest retained size and the path to the GC root. Two class histograms (`jcmd <pid> GC.class_histogram`) a few minutes apart show which class grows.

**Example (a booking service):**

```java
class SeatService {
    private static final Map<String, Booking> CACHE = new HashMap<>();   // every booking id, forever
    Booking find(String id) { return CACHE.computeIfAbsent(id, repo::load); }
}
```

Fix: a bounded cache with eviction (Caffeine, or a `LinkedHashMap` with `removeEldestEntry`). `WeakReference` and `SoftReference` let the GC clear an entry, but their timing is not under your control, so use a proper cache for anything that needs a size limit.

**Collectors in one line each:** G1 is the default since Java 9 ([JEP 248](https://openjdk.org/jeps/248)) and aims for a pause target (200 ms by default). ZGC targets very short pauses on large heaps and has a generational mode since Java 21 ([JEP 439](https://openjdk.org/jeps/439)). Parallel favours throughput. For the details see [Garbage collection](03-dsa-and-interview/concepts/garbage-collection.md).

**Interviewer follows up:** "The service restarts every night with an OOM. What do you do first?" *Add `-XX:+HeapDumpOnOutOfMemoryError`, turn on GC logging (`-Xlog:gc*`), and read the dump. More in [Production debugging drills](13-senior-lab/production-debugging.md).*

</details>

**What-if:** In Level 2, keep a second strong local reference to one `Node`. Predict the `WeakReference`. *It is not cleared, because a root still reaches the object (run on JDK 25.0.3: `get()` stayed non-null).*

**Trap:** "Java has a garbage collector, so it cannot leak." It cannot leak unreachable objects. Reachable and useless is the leak.

**When not to:** Do not call `System.gc()` in application code, and do not tune collector flags before you have a GC log that shows a problem. Do not use `finalize` to free memory ([C31](13-senior-lab/oops-why-design.md)).

**Pushback:** *Interviewer: "A bigger heap fixes OOM."* Reply: "It delays a leak and makes each full collection and heap dump slower. I find what keeps the objects first, then size the heap."

**If you come from:** C# also has a tracing, generational GC with `IDisposable` for non-memory resources. Python uses reference counting plus a cycle collector. Go has a tracing GC and escape analysis. C++ has no GC, so ownership is explicit.

**Version line:** PermGen replaced by Metaspace: Java 8. G1 default: Java 9 (JEP 248). Generational ZGC: Java 21 (JEP 439).

**Revise the basics:** [Object and memory](03-dsa-and-interview/oops/object-memory.md), [JVM internals](03-dsa-and-interview/concepts/jvm-internals.md).

```quiz
Q: Two objects point to each other, and no static field, local variable or thread reaches either. What does HotSpot's GC do?
- Keeps them, because each has one reference
+ Collects them, because reachability from GC roots is what counts and not a reference count
- Throws a memory error
- Collects only one of them
? HotSpot marks from the roots, so an island of objects is garbage even if it has internal references.

Q: Which is a real memory leak in a Java service?
- A local variable that goes out of scope
+ A static HashMap used as a cache with no eviction
- An object that has no references
- A short-lived object created in a loop
? A static map is a GC root path, so everything in it stays reachable.

Q: Why does a ThreadLocal on a pooled thread often leak?
- ThreadLocal values are stored in Metaspace
+ The pool thread lives as long as the pool, so the value stays reachable until remove() is called
- ThreadLocal is never cleared when the thread ends
- The GC ignores thread-local data
? The map's key is weak but its value is strong, and stale entries are cleared only when the map is used again on that thread. Call remove() in a finally block when the task finishes.

Q: A heap dump shows one HashMap with a retained size of 3 GB, reachable from a static field. What is the next step?
- Increase -Xmx
+ Find who adds to the map and decide the eviction rule
- Call System.gc() every minute
- Switch from G1 to ZGC
? The path to the GC root shows what holds the memory. A different collector does not free reachable objects.
```

---

## C35. Why threads, why locks, and why thread pools?

**Spine:** Threads let a program use the time it would spend waiting on a database or a bank, and use more than one CPU core. Once threads share mutable state they need a lock or an atomic. A thread pool caps how many threads exist.

**Analogy:** A restaurant kitchen. One cook per order would fill the kitchen, so a fixed team takes orders from a queue. **Breaks at:** cooks see the shared stove being used. Threads do not see each other's writes without a lock or memory barrier ([C30](13-senior-lab/oops-why-design.md)).

### Level 1: Why do we need threads at all?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** There are two reasons. The first is waiting: a UPI call spends about 300 ms waiting for the bank, and a single thread does nothing in that time, so other requests queue behind it. With threads, another request runs while one waits. The second is CPU: a task that needs 8 cores of computing can only use them with 8 threads. A platform thread costs an OS thread and a stack (the default is about 1 MB of reserved address space on 64-bit platforms), so you cannot have a million of them.

**Example:** A checkout needs inventory, price and fraud checks, each about 300 ms. Run one after the other: about 900 ms. Run in parallel on three threads: about 300 ms.

```java
ExecutorService pool = Executors.newFixedThreadPool(3);
Future<Boolean> stock = pool.submit(() -> inventory.check(cart));
Future<Money>   price = pool.submit(() -> pricing.total(cart));
Future<Boolean> fraud = pool.submit(() -> risk.ok(user));
// get() the three results: the wait is the slowest call, not the sum
```

**What if one call hangs?** `get()` with no arguments waits forever, so one stuck fraud check holds the request thread for good. Use `get(500, TimeUnit.MILLISECONDS)`, which throws `TimeoutException`, and then call `cancel(true)`. Cancelling interrupts the task, and a timed-out task that you do not cancel keeps running and keeps its pool thread.

**Example (run on JDK 25.0.3):** the fraud service takes 5 seconds, and the checkout can wait 500 ms.

```java
Future<String> fraud = pool.submit(() -> { Thread.sleep(5_000); return "ok"; });
try {
    String r = fraud.get(500, TimeUnit.MILLISECONDS);
} catch (TimeoutException e) {
    fraud.cancel(true);              // interrupts the sleeping task and frees the pool thread
    // answer "payment under review" instead of hanging the request
}
// printed: TimeoutException after ~500 ms, cancel=true
```

Most modern code composes the calls with `CompletableFuture` (Java 8) instead, and gives a fallback value on timeout:

```java
var stock = CompletableFuture.supplyAsync(() -> inventory.check(cart), pool);
var price = CompletableFuture.supplyAsync(() -> pricing.total(cart), pool);
var fraud = CompletableFuture.supplyAsync(() -> risk.check(user), pool)
        .orTimeout(500, TimeUnit.MILLISECONDS)           // Java 9: completes with TimeoutException
        .exceptionally(ex -> "REVIEW");                  // fallback instead of failing the checkout
CompletableFuture.allOf(stock, price, fraud).join();    // waits for all three, about the slowest one
```

Run on JDK 25.0.3 with a 5-second task: the future gave `fallback: TimeoutException` after about 500 ms.

Pass your own executor. Without it, `supplyAsync` uses the shared `ForkJoinPool.commonPool()`, which has the same blocking risk as parallel streams ([C33](13-senior-lab/oops-why-language.md)). Note that `orTimeout` completes the future exceptionally but does not interrupt the running task.

**Thread basics:** `start()` asks the JVM to create a new thread that then runs `run()`. Calling `run()` directly just runs the method on the current thread, so nothing happens in parallel, and calling `start()` twice throws `IllegalThreadStateException`. `Runnable.run()` returns nothing and cannot throw a checked exception. `Callable.call()` returns a value and may throw, and you read the value from the `Future`. A thread is in one of six states (`Thread.State`): `NEW`, `RUNNABLE`, `BLOCKED` (waiting to enter a `synchronized` block), `WAITING` (in `wait()`, `join()` or `park` with no timeout), `TIMED_WAITING` (`sleep`, or a wait with a timeout) and `TERMINATED`.

**Interviewer follows up:** "Why a pool? Why not `new Thread` for every task?"

</details>

### Level 2: Why executors, and how do you size and configure one?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Creating a thread is expensive, and an unbounded number of threads exhausts memory and makes the OS spend its time switching. A `ThreadPoolExecutor` reuses a fixed set of threads, holds extra tasks in a queue and applies a rejection policy when the queue is full. For CPU-bound work, size the pool close to the core count. For work that mostly waits, a larger pool is fine, roughly cores x (1 + wait time / compute time) as a start, then measure.

**The order a `ThreadPoolExecutor` uses:** With core size 5, max size 20 and a queue, a new task goes (1) to a new thread while fewer than 5 threads exist, (2) otherwise into the queue, and (3) only when the queue is full, to a new thread, up to 20. Beyond that the rejection policy runs. So with an unbounded `LinkedBlockingQueue`, step 3 never happens: at most 5 threads run and the max of 20 is never used. `newCachedThreadPool()` uses a `SynchronousQueue`, which holds nothing, so every task that finds no idle thread gets a new thread, with no upper limit. The default policy, `AbortPolicy`, throws `RejectedExecutionException`. `shutdown()` stops accepting tasks and lets queued ones finish. `shutdownNow()` also drops the queue and interrupts running tasks.

**The trap in the factory methods:** `Executors.newFixedThreadPool(n)` uses an unbounded queue. Under a traffic spike the queue grows until the JVM runs out of memory, with no back-pressure. Build a `ThreadPoolExecutor` with a bounded `ArrayBlockingQueue` and a policy such as `CallerRunsPolicy`, which slows the producer down. Name your threads so a thread dump is readable.

**Example (run on JDK 25.0.3):** A task that throws, submitted with `submit`, did not print anything. The exception was stored in the `Future` and appeared only when `get()` threw `ExecutionException` with the original as its cause. With `execute`, the exception reaches the thread's uncaught-exception handler instead. A fire-and-forget `submit` can therefore lose an error.

**Spring:** Spring Boot configures a task executor for you, and `spring.task.execution.pool.*` properties set its size and queue capacity. Which beans use it is covered on the Spring pages.

**Interviewer follows up:** "`synchronized` already exists. Why would I use `ReentrantLock`?"

</details>

### Level 3: What do locks, `wait` and `notify` need, and what do virtual threads change?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `synchronized` is simple and releases the lock for you, even on an exception. It cannot time out, cannot be interrupted while waiting and has one wait set per object. `ReentrantLock` adds `tryLock()` and `tryLock(timeout)`, `lockInterruptibly()`, an optional fair ordering and several `Condition` queues. The price is that you must call `unlock()` in a `finally` block. In a booking flow, `tryLock(200, MILLISECONDS)` on a seat lets you answer "seat busy" instead of piling up threads behind a slow holder.

**What `synchronized` locks:** Every object has one monitor. A `synchronized` instance method locks `this`, so two synchronized instance methods on the same object exclude each other, while the same method on two different objects runs in parallel. A `static synchronized` method locks the `Class` object, so it does not exclude instance methods of the same class. A `synchronized (lock) { }` block locks whatever object you name. A private `final Object lock = new Object()` keeps outside code from taking your lock. *Reentrant* means a thread that already holds a monitor can enter it again: a synchronized method can call another synchronized method on the same object without blocking itself. The JVM counts the entries and releases the lock when the count reaches zero. `ReentrantLock` keeps the same count, which is where its name comes from.

**Example (run on JDK 25.0.3): which calls wait for which**

```java
class Counter {
    synchronized void slowInstance() throws InterruptedException {   // locks this
        System.out.println("instance start"); Thread.sleep(300); System.out.println("instance end");
    }
    static synchronized void quickStatic() { System.out.println("static ran"); }   // locks Counter.class
}

// Case A: thread 1 is inside slowInstance(), main calls Counter.quickStatic()
//   prints: instance start / static ran / instance end   -> different locks, no waiting
// Case B: two threads call slowInstance() on the SAME Counter
//   prints: instance start / instance end / instance start / instance end, about 600 ms in total
//   -> same lock (this), so the second thread waits for the first
```

Reentrancy in a wallet:

```java
class Account {
    private long balance = 100;
    synchronized void withdraw(long p) { if (canWithdraw(p)) balance -= p; }   // holds the lock on this...
    synchronized boolean canWithdraw(long p) { return balance >= p; }           // ...and enters it again
}
// new Account().withdraw(30) leaves balance 70. If locks were not reentrant,
// withdraw would wait forever for a lock that its own thread already holds.
```

**Example (run on JDK 25.0.3):** The main thread held a `ReentrantLock`. A second thread called `tryLock()` and got `false`, then `tryLock(100, MILLISECONDS)` and also got `false`, instead of blocking.

```java
if (seatLock.tryLock(200, TimeUnit.MILLISECONDS)) {
    try { book(seat); } finally { seatLock.unlock(); }
} else {
    return "seat busy";
}
```

**`wait` and `notify`:** They work only while holding the object's monitor, or they throw `IllegalMonitorStateException`. `wait` releases the monitor and sleeps, and `notify` wakes one waiter. Always call `wait` in a `while` loop that rechecks the condition, because a thread can wake up spuriously or another thread can take the item first. Prefer `notifyAll`, since `notify` may wake the wrong waiter. In new code a `BlockingQueue` or a `Condition` replaces most hand-written `wait` and `notify`. Run on JDK 25.0.3: a consumer waiting in a `while (!ready) m.wait()` loop woke after `notifyAll` and saw the flag.

```java
synchronized (m) { while (!ready) m.wait(); consume(); }    // consumer
synchronized (m) { ready = true; m.notifyAll(); }           // producer
```

**`sleep` or `wait`:** `Thread.sleep` pauses the current thread and keeps any lock it holds. `wait` releases the object's monitor while it waits, which is why other threads can enter and call `notify`.

**Deadlock:** It needs four conditions together: mutual exclusion, hold and wait, no preemption (a lock cannot be taken away) and a circular wait. Example: thread A locks account 1 and then wants account 2, while thread B locks account 2 and then wants account 1. Break the cycle by always locking in one fixed order (for example, the lower account id first), or use `tryLock` with a timeout and release what you hold when it fails. A thread dump (`jcmd <pid> Thread.print`) reports a deadlock and the locks involved.

**Virtual threads (Java 21, [JEP 444](https://openjdk.org/jeps/444)):** They are cheap enough to create one per blocking task, so you do not pool them. They help when the work mostly waits and give no gain for CPU-bound work. They do not make the downstream resource bigger: if 10,000 virtual threads call a database whose connection pool has 10 connections, about 10 run and the rest wait for a connection, and the pool's timeout may fire. Limit concurrency on purpose with a `Semaphore` (or rely on the connection pool's wait) sized to what the database can take. Each virtual thread can have its own `ThreadLocal` values, so with a million threads a heavy `ThreadLocal` costs a lot of memory. Before Java 24, blocking inside `synchronized` could pin the carrier thread ([C30](13-senior-lab/oops-why-design.md)).

**Interviewer follows up:** "How do you stop a thread?" *You ask it to stop. `interrupt()` sets a flag and makes blocking calls throw `InterruptedException`. The task must check the flag or catch the exception, clean up and return. If you catch `InterruptedException` and cannot rethrow it, call `Thread.currentThread().interrupt()` to restore the flag. `Thread.stop` can leave objects half updated, so it was deprecated long ago and throws `UnsupportedOperationException` since Java 20.*

</details>

**What-if:** In the consumer, replace `while (!ready)` with `if (!ready)`. Predict the risk. *After a spurious wakeup, or when another consumer has already taken the item, the thread continues with the condition false.*

**Trap:** "`Executors.newFixedThreadPool` is production-safe because the thread count is fixed." The thread count is fixed. The queue is not.

**When not to:** Do not add threads to a CPU-bound task beyond the core count. Do not pool virtual threads. Do not create a pool per request.

**Pushback:** *Interviewer: "Just use parallel streams."* Reply: "They share one common pool. A blocking call inside one starves every other parallel stream in the JVM ([C33](13-senior-lab/oops-why-language.md)). For blocking I/O I use my own executor or virtual threads."

**If you come from:** Node.js runs your code on one event-loop thread and offloads I/O. C# uses `Task` and `async`/`await` over a thread pool. Python threads share the GIL, so CPU-bound work uses processes. Go goroutines are close to Java's virtual threads.

**Version line:** `java.util.concurrent`: Java 5. Virtual threads: Java 21 (JEP 444). `synchronized` no longer pins a virtual thread: Java 24 ([JEP 491](https://openjdk.org/jeps/491)).

**Revise the basics:** [Multithreading](03-dsa-and-interview/oops/03-multithreading.md), [Multithreading tricks](03-dsa-and-interview/oops/multithreading-tricks.md), [Concurrency deep dive](03-dsa-and-interview/concepts/concurrency-deep-dive.md).

```quiz
Q: A task submitted with ExecutorService.submit throws an IllegalStateException and nobody calls get() on the Future. What do you see?
- A stack trace on the console
+ Nothing, because the exception is stored in the Future
- The pool shuts down
- The exception is retried
? submit wraps the task in a FutureTask that keeps the exception. get() rethrows it as ExecutionException.

Q: What is the risk of Executors.newFixedThreadPool(10) under a traffic spike?
- It creates more than 10 threads
+ Its queue is unbounded, so waiting tasks pile up in memory
- It rejects every task
- It runs tasks on the caller thread
? Build a ThreadPoolExecutor with a bounded queue and a rejection policy.
Q: A ThreadPoolExecutor has core size 5, max size 20 and an unbounded LinkedBlockingQueue. Under heavy load, how many threads run?
- 20, because max is the limit
+ 5, because tasks go to the queue once core threads are busy and the queue never fills
- 1, because the queue serializes tasks
- 25
? Order: core threads, then the queue, then extra threads up to max only when the queue is full.
Q: What does calling run() on a Thread object directly do?
- Starts a new thread
+ Runs the method on the current thread, with no new thread
- Throws IllegalThreadStateException
- Starts a daemon thread
? Only start() creates a thread.
Q: Two threads each hold one lock and wait for the other's. Which change removes the deadlock?
- Add more threads
+ Make every thread take the locks in the same fixed order
- Replace notify with notifyAll
- Call Thread.sleep before locking
? A fixed lock order breaks the circular wait.
Q: 10,000 virtual threads call a database with a pool of 10 connections. What happens?
- All 10,000 run queries at once
+ About 10 run and the rest wait, so limit concurrency with a Semaphore or the pool wait
- The JVM creates more connections
- The virtual threads are rejected
? Virtual threads make waiting cheap. They do not add database capacity.

Q: Which of these does ReentrantLock offer that synchronized does not?
- Mutual exclusion
- Reentrancy
+ A timed tryLock that gives up instead of waiting forever
- Visibility of changes between threads
? Both give mutual exclusion, reentrancy and visibility. tryLock with a timeout, interruptible locking, fairness and multiple conditions are the additions.

Q: Why is wait() called inside a while loop?
- To make the thread run faster
+ The condition may be false again after waking, because of a spurious wakeup or another consumer
- wait() returns immediately otherwise
- The JVM requires a loop
? Always recheck the condition after waking.

Q: Thread 1 is inside a synchronized instance method of an object. Thread 2 calls a static synchronized method of the same class. What happens?
- Thread 2 waits until thread 1 leaves
+ Thread 2 runs at once, because the static method locks the Class object and the instance method locks this
- Deadlock
- IllegalMonitorStateException
? Instance synchronized locks this, static synchronized locks the Class object. They are different monitors.

Q: A checkout calls future.get() on three tasks and one remote call never returns. What happens to the request?
- get() returns null after the default timeout
+ It blocks forever, because get() without arguments has no timeout
- The executor cancels the task after 30 seconds
- get() throws ExecutionException at once
? Use get(timeout, unit) or CompletableFuture.orTimeout, then cancel the task.
```
