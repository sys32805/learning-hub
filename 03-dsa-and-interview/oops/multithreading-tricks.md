# Multithreading — trick questions

**Full Q&A dump:** [03-multithreading.md](03-dsa-and-interview/oops/03-multithreading.md)

**Level:** Service basics → Product concurrency  
**Examples you can run:** [19. Multithreading](03-dsa-and-interview/oops/examples.md?id=_19-multithreading-lost-updates-on-a-shared-counter), with real output.

---

## Core concepts

| Term | Meaning |
|------|---------|
| Process | Independent; own memory |
| Thread | Lightweight; shares process heap |
| Parallelism | Multiple cores at once |
| Concurrency | Progress on many tasks (may interleave) |

**Practical example:** your Spring Boot service is one **process** with its own memory. Tomcat gives each incoming request its own **thread**, and all those threads share the same heap, so they all see the same `@Service` beans. When 200 users check out at once on an 8-core machine, the threads make progress together (**concurrency**), and up to 8 of them actually run at the same instant (**parallelism**).

---

## Create threads

1. `extends Thread`  
2. `implements Runnable` (preferred — keep inheritance free)  
3. `Callable` + `Future` (return value / exception)  
4. ExecutorService / thread pools  

```java
ExecutorService pool = Executors.newFixedThreadPool(4);
Future<Integer> f = pool.submit(() -> 42);
```

**Practical example (checkout calls three services at once):**

```java
ExecutorService pool = Executors.newFixedThreadPool(3);
Future<Boolean> stock = pool.submit(() -> inventory.inStock(cart));    // Callable: returns a value
Future<Long>    price = pool.submit(() -> pricing.total(cart));
Future<Boolean> fraud = pool.submit(() -> risk.isSafe(user));

if (stock.get() && fraud.get()) charge(price.get());                   // waits for each result
pool.submit(() -> analytics.track("checkout", user));                 // Runnable: fire and forget
```

**Result:** if each call takes about 300 ms, the page takes about 300 ms instead of 900 ms. A pool reuses 3 threads instead of creating new ones per request. In real code, create the pool once (as a bean), not per request, and use `get(timeout, unit)` so one slow service cannot hang the page.

---

## `synchronized` / visibility

- `synchronized` → mutual exclusion + happens-before  
- `volatile` → visibility, not atomic compound actions  
- `wait` / `notify` must be inside synchronized on same monitor  

**Practical example (the last seat):**

```java
class Show {
  private int seatsLeft = 1;
  synchronized boolean book() {                 // one thread at a time
    if (seatsLeft == 0) return false;
    seatsLeft--;
    return true;
  }
}
```

Two users press "Book" for the last seat at the same moment. Without `synchronized`, both threads can read `seatsLeft == 1`, both decrement, and both get a ticket for one seat. With it, the second thread waits, sees 0 and gets `false`.

**Practical example for `volatile` (stopping a background job):** `private volatile boolean running = true;` in a report exporter. The admin's "Stop" button sets `running = false` on one thread, and the export loop `while (running) { ... }` on another thread sees the change at once. Without `volatile`, the loop may never see it and keep exporting.

---

## Trick questions

**Q:** `start()` vs `run()`?  
**A:** `start()` creates new thread then calls `run`. Calling `run()` directly = same thread (no concurrency).

**Practical example:** `new Thread(() -> sendInvoiceEmail(order)).run();` sends the email on the request thread, so the user waits 3 seconds for the "order placed" page. `.start()` sends it on a new thread, and the page returns at once.

**Q:** Why Runnable over Thread?  
**A:** Java single inheritance; composition; same task reused with pools.

**Practical example:** `class InvoiceTask implements Runnable` can be given to an `ExecutorService`, a `ScheduledExecutorService` or a virtual thread, and `InvoiceTask` can still extend your own `BaseTask` class. `class InvoiceTask extends Thread` can only ever be its own thread.

**Q:** Can we restart a dead thread?  
**A:** No — create new Thread instance.

**Practical example:** a "retry sync" button calls `syncThread.start()` a second time and gets `IllegalThreadStateException`. Submit a new task to a pool instead: `pool.submit(syncTask)`.

**Q:** Daemon thread?  
**A:** JVM exits when only daemons remain (`setDaemon(true)` before start).

**Practical example:** a background thread that refreshes a cache every minute is marked daemon, so the application can shut down without waiting for it. Never make a thread daemon if it writes files or sends payments: it can be killed in the middle when the JVM exits.

**Q:** `sleep` vs `wait`?  
**A:** `sleep` doesn’t release lock. `wait` releases monitor; needs notify.

**Practical example:** a delivery thread inside `synchronized (orderQueue)` calls `Thread.sleep(5000)` to wait for orders. For 5 seconds no other thread can even add an order, because the lock is still held. `orderQueue.wait()` releases the lock, so the order-taking thread can add an order and call `notifyAll()` to wake it. In new code use a `BlockingQueue` and `take()`.

**Q:** Deadlock conditions?  
**A:** Mutual exclusion, hold-and-wait, no preemption, circular wait.

**Practical example:** transfer A→B locks account A then B, and at the same moment transfer B→A locks B then A. Each holds one lock and waits for the other forever. Fix: always lock the account with the smaller id first, so both transfers lock in the same order. `jcmd <pid> Thread.print` reports "Found one Java-level deadlock" with both threads.

**Q:** `volatile` enough for `count++`?  
**A:** No — need `AtomicInteger` or synchronized.

**Practical example:** a `volatile int ordersToday` incremented by 4 request threads, 100,000 times each, ends well below 400,000, because `++` is read, add, write, and two threads can read the same value. `AtomicInteger.incrementAndGet()` gives exactly 400,000. See the [counter example](03-dsa-and-interview/oops/examples.md?id=_19-multithreading-lost-updates-on-a-shared-counter).

**Q:** Thread-safe singleton (classic)?  
**A:** Enum singleton, or holder idiom, or double-check + `volatile`.

**Practical example:** `enum IdGenerator { INSTANCE; private final AtomicLong next = new AtomicLong(); long nextId() { return next.incrementAndGet(); } }` is created once by the JVM, safely, even if 50 request threads ask for it at the same moment. In Spring, a normal `@Component` gives the same "one instance" without writing a singleton.

**Q:** Callable vs Runnable?  
**A:** Callable returns value and can throw checked exceptions.

**Practical example:** `pool.submit(() -> pricing.total(cart))` is a `Callable<Long>`: `future.get()` gives the total, and if pricing throws, `get()` throws `ExecutionException` with the real error as its cause. `pool.submit(() -> analytics.track(...))` is a `Runnable`: nothing to return.

**Q:** What is ThreadLocal?  
**A:** Per-thread variable copy — useful for context; must remove to avoid leaks in pools.

**Practical example:** a filter stores the logged-in user in `ThreadLocal<User> CURRENT` so any layer can read it during the request. Tomcat threads are reused, so if the filter does not call `CURRENT.remove()` in `finally`, the next request on that thread can see the previous user, which is a security bug and a memory leak.

**Q:** Happens-before (one line)?  
**A:** Guarantees memory visibility order between actions (sync, volatile, start/join…).

**Practical example:** thread A loads the price list into a plain `Map` and then sets `volatile boolean loaded = true`. Thread B reads `loaded == true` and is guaranteed to see the whole map, because the volatile write happens-before the read that sees it.

```java
synchronized (lock) {
  while (!ready) lock.wait();
  // work
  lock.notifyAll();
}
```

**Practical example:** a kitchen screen thread waits with `while (orders.isEmpty()) orders.wait();` and the order thread does `orders.add(o); orders.notifyAll();`, both inside `synchronized (orders)`. The `while` re-checks the condition, because another cook may have taken the order first, or the thread may wake without a notify.

Next: [Daily revision](03-dsa-and-interview/oops/daily-revision.md)
