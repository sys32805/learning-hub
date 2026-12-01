# Java Memory Model (JMM)

**Level:** SDE-2 / SDE-3
**Related:** [Concurrency deep dive](03-dsa-and-interview/concepts/concurrency-deep-dive.md) | [JVM internals](03-dsa-and-interview/concepts/jvm-internals.md) | [Multithreading Q&A](03-dsa-and-interview/oops/03-multithreading.md)

---

## 1. Why it exists
CPUs keep values in registers and per-core caches. Compilers and CPUs reorder instructions. Without rules, one thread may never see another thread's write, or may see writes in a different order. The JMM defines when a write by one thread is guaranteed visible to another.

## 2. Three problems
| Problem | Meaning | Fixed by |
|---------|---------|----------|
| Atomicity | `count++` is read, add, write: three steps | `synchronized`, `AtomicInteger`, locks |
| Visibility | Other thread doesn't see the new value | `volatile`, `synchronized`, `final`, happens-before |
| Ordering | Reordering by compiler / CPU | `volatile`, `synchronized`, memory barriers |

## 3. Happens-before
If action A happens-before B, then A's effects are visible to B and A is ordered before B.

Rules to memorise:
1. **Program order:** each action in a thread happens-before later actions in that same thread.
2. **Monitor lock:** an unlock of a monitor happens-before every later lock of the same monitor.
3. **Volatile:** a write to a volatile field happens-before every later read of it.
4. **Thread start:** `Thread.start()` happens-before any action in the started thread.
5. **Thread join:** all actions in a thread happen-before `join()` returns.
6. **Transitivity:** A before B and B before C implies A before C.
7. `ExecutorService.submit`, `BlockingQueue.put/take`, `ConcurrentHashMap` writes and `Future.get` all establish happens-before.

## 4. `volatile`
- Guarantees visibility and ordering of that variable.
- Does **not** make compound actions atomic. `volatile int count; count++` is still a race.
- Good for: status flags (`running`), safe publication of an immutable object, double-checked locking.

```java
public class Singleton {
    private static volatile Singleton instance;   // volatile is required
    private Singleton() {}

    public static Singleton getInstance() {
        if (instance == null) {                    // first check, no lock
            synchronized (Singleton.class) {
                if (instance == null) {            // second check
                    instance = new Singleton();    // without volatile, can publish a half-built object
                }
            }
        }
        return instance;
    }
}
```
Without `volatile`, `new` can be reordered: allocate, publish the reference, then run the constructor. Another thread could see a non-null but unconstructed object.

## 5. `synchronized`
- Mutual exclusion plus visibility. Entering reads fresh values, exiting flushes writes.
- Reentrant: the same thread can re-enter a monitor it holds.
- Instance method locks `this`. Static method locks the `Class` object. A block locks the object you name.
- Keep blocks small. Never call unknown code (alien methods) while holding a lock.

## 6. `final` fields
Properly constructed objects with `final` fields are safely visible to other threads without synchronisation, if `this` does not escape during construction. This is why immutable objects are thread-safe.

## 7. Safe publication ways
- Static initialiser.
- Store in a `volatile` field or an `AtomicReference`.
- Store in a `final` field of a properly constructed object.
- Guard with a lock.
- Put into a thread-safe collection.

## 8. CAS and atomics
Compare-and-swap is a single CPU instruction: "set to new only if the current value is expected".
```java
AtomicInteger counter = new AtomicInteger();
counter.incrementAndGet();           // lock-free, retries on conflict

// what it does internally
int prev;
do { prev = counter.get(); }
while (!counter.compareAndSet(prev, prev + 1));
```
- Lock-free, scales well at low to moderate contention.
- ABA problem: value goes A, B, A and CAS can't tell. `AtomicStampedReference` adds a version.
- Under heavy contention use `LongAdder`, which spreads updates across cells.

## 9. Interview answers
**Q: What does `volatile` guarantee?**
Every read sees the latest write to that variable, and it prevents reordering around it. It does not give atomicity for read-modify-write.

**Q: `volatile` vs `synchronized`?**
`volatile` is visibility and ordering for a single variable, with no blocking. `synchronized` adds mutual exclusion for a block of code and visibility for everything touched inside.

**Q: Why is double-checked locking broken without `volatile`?**
Instruction reordering can publish the reference before the constructor finishes.

**Q: Is `i++` on an `int` thread-safe if `i` is volatile?**
No. It is three operations.

**Q: Are reads and writes of `long` atomic?**
Not guaranteed for non-volatile `long` and `double` on 32-bit JVMs (word tearing). `volatile` makes them atomic.
