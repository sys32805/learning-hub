# Production debugging drills

"Walk me through how you would debug it" is a favourite senior question. A good answer names the tool, the signal you look for, and what you conclude from it.

## The triage loop

```mermaid
flowchart TD
  A[Alert: slow or failing] --> B{What changed?}
  B -->|Deploy or config| C[Roll back first, investigate after]
  B -->|Nothing| D{Which resource is saturated?}
  D -->|CPU high| E[Thread dump plus top -H]
  D -->|Memory growing| F[Heap dump plus GC logs]
  D -->|CPU low, latency high| G[Waiting: DB pool, locks, remote calls]
  D -->|Errors only| H[Logs by traceId, then dependencies]
```

Stabilise first (roll back, scale out, shed load), then find the root cause. Say this explicitly in an interview.

## Drill 1: CPU at 100%

```bash
top -H -p <pid>                 # find the hottest thread, note its decimal id
printf '%x\n' <thread-id>       # convert to hex
jcmd <pid> Thread.print > t1.txt   # or: jstack <pid>
# search t1.txt for "nid=0x<hex>" and read the stack
```

Take **three dumps, 5 to 10 seconds apart**. A thread that sits at the same frame in every dump is the suspect.

```quiz
Q: One thread has `nid` matching the hot thread and its stack shows `java.util.HashMap.get` in a loop. What is a likely cause?
- A garbage collection pause
+ An unsynchronised HashMap used by several threads (on older JDKs this could create a cyclic bucket chain)
- A slow SQL query
- Too many Tomcat threads
? Check whether the map is shared. Replace with `ConcurrentHashMap`. If the hot threads are named `GC Thread`, `G1 Conc`, or similar, the problem is memory pressure, not your code.
```

## Drill 2: OutOfMemoryError

Enable these **before** you need them:

```text
-XX:+HeapDumpOnOutOfMemoryError
-XX:HeapDumpPath=/dumps
-Xlog:gc*:file=/logs/gc.log:time,uptime
```

On a live process: `jcmd <pid> GC.heap_dump /tmp/heap.hprof`.

Open the dump in Eclipse MAT and look at the **dominator tree** and the "Leak Suspects" report.

```quiz
Q: The message is `java.lang.OutOfMemoryError: Metaspace`. What do you suspect first?
- Too many objects in the old generation
+ A class loader leak or runaway class generation (redeploys, proxies, reflection)
- A thread stack that is too large
- A full disk
? Metaspace holds class metadata. Heap size does not fix it. Look for repeated hot redeploys, dynamic proxy or bytecode generation in a loop, and an unbounded `-XX:MaxMetaspaceSize`.

Q: A container has a 2 GB memory limit and the pod is killed with exit code 137, but the Java heap dump shows no OutOfMemoryError. Why?
+ The total process memory (heap, metaspace, thread stacks, direct buffers) exceeded the limit, and the kernel OOM killer stopped it
- The JVM crashed because of a bug
- The garbage collector failed
- Kubernetes ran out of disk
? Do not set `-Xmx` equal to the container limit. Use `-XX:MaxRAMPercentage` (for example 60 to 75) and leave room for off-heap memory. The default `MaxRAMPercentage` is only 25.
```

## Drill 3: the hanging request and the deadlock

```bash
jcmd <pid> Thread.print | grep -A 30 "Found one Java-level deadlock"
```

```java
// Thread 1: lock(A) then lock(B)     Thread 2: lock(B) then lock(A)
```

<details>
<summary>How do you prevent it, and how do you detect a database-level deadlock?</summary>

**Java:** always acquire locks in a fixed global order, use `tryLock(timeout)`, keep critical sections small, and avoid calling unknown code (callbacks, remote calls) while holding a lock.

**Database:** two transactions update the same rows in opposite order. The database kills one with a deadlock error. Prevent it by updating rows in a consistent order (for example sorted by id), keeping transactions short, and retrying the failed transaction. Look at `SHOW ENGINE INNODB STATUS` (MySQL) or `pg_locks` and the Postgres log for details.
</details>

## Drill 4: slow endpoint, low CPU

Low CPU and high latency means threads are **waiting**. In the thread dump, count what the request threads are waiting for.

| Dump shows | Meaning | Next step |
|-----------|---------|-----------|
| Many threads in `HikariPool.getConnection` | Connection pool exhausted | Find who holds connections (leak detection, long transactions) |
| Threads in `SocketInputStream.read` / `HttpClient` | Waiting on a remote service | Add timeouts, circuit breaker, check the dependency |
| Threads `BLOCKED` on a monitor | Lock contention | Find the owner thread in the dump |
| Threads `WAITING` in a queue `take` | Idle pool workers | Normal, not the problem |

```quiz
Q: Latency is high, CPU is 10%, and 150 of 200 Tomcat threads show `HikariPool.getConnection`. What do you do first?
- Increase Tomcat `max-threads`
+ Find what is holding connections: slow queries, a remote call inside a transaction, or a connection leak
- Restart the database
- Add more application instances immediately
? More Tomcat threads would just queue more waiters. More instances multiplies the load on the same database. Fix connection hold time. See [Spring scenarios](13-senior-lab/spring-boot-scenarios.md).
```

## Drill 5: a query that got slow overnight

```sql
EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 42 ORDER BY created_at DESC LIMIT 20;
```

Look for: `Seq Scan` on a large table, a sort step with a large row count, and a big gap between estimated and actual rows (stale statistics).

```quiz
Q: The table has an index on `(customer_id)`. The query filters by `customer_id` and sorts by `created_at DESC`. Which index serves the query best?
- An index on `(created_at)`
+ A composite index on `(customer_id, created_at DESC)`
- An index on `(created_at, customer_id)`
- No index, the planner handles it
? Equality columns go first, then the sort column, so the database reads the rows already in order and stops at 20. See [Indexes and tuning](10-database/indexes-and-query-tuning.md).
```

## Say it in 60 seconds

Practise this opening: *"First I check whether something changed and stabilise, by rolling back if there was a deploy. Then I identify which resource is saturated using metrics. For CPU I take three thread dumps and map the hot thread by hex id. For memory I look at the GC log, then a heap dump in MAT. For high latency with low CPU I look for waiting threads: pool, lock, or remote call. I confirm the cause with evidence before changing anything, and add a test or an alert so it does not return."*
