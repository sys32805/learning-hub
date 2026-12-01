# Garbage collection

**Level:** SDE-2 / SDE-3
**Related:** [JVM internals](03-dsa-and-interview/concepts/jvm-internals.md) | [Java memory model](03-dsa-and-interview/concepts/java-memory-model.md) | [Senior Java Q&A](03-dsa-and-interview/concepts/java-senior-qa-bank.md)

---

## 1. What the GC does
It finds objects that no GC root can reach and frees their memory. GC roots: local variables on thread stacks, static fields, active threads, JNI references.

Reachability, not reference counting. Two objects that point at each other but are unreachable from any root are still collected.

## 2. Generational heap
```text
Heap
 |-- Young generation
 |     |-- Eden        (new objects)
 |     |-- Survivor S0 / S1
 |-- Old generation    (long-lived objects)
Metaspace (off heap): class metadata
```
- Most objects die young (weak generational hypothesis). Minor GC cleans Young only and is fast.
- An object surviving several minor GCs (tenuring threshold, default up to 15) is promoted to Old.
- Large objects can go straight to Old (G1 calls them humongous).
- Major / Full GC cleans Old (and Young). Full GC is a long stop-the-world pause. Avoiding it is the main goal of tuning.

## 3. Basic algorithms
| Algorithm | Idea | Cost |
|-----------|------|------|
| Mark-Sweep | Mark live, sweep dead | Fragmentation |
| Mark-Compact | Mark live, slide them together | Pause to move objects |
| Copying | Copy live objects to an empty space | Needs spare space, great for Young |

## 4. Collectors to know
| Collector | Flag | Use when | Notes |
|-----------|------|----------|-------|
| Serial | `-XX:+UseSerialGC` | Tiny heaps, single core | Stop-the-world |
| Parallel | `-XX:+UseParallelGC` | Batch jobs, throughput first | Multi-threaded, long pauses OK |
| G1 | `-XX:+UseG1GC` (default since Java 9) | General servers, heap 4 GB to ~32 GB | Heap split into regions, targets a pause goal with `-XX:MaxGCPauseMillis` |
| ZGC | `-XX:+UseZGC` | Very low latency, big heaps | Concurrent, pauses well under 10 ms. Generational ZGC arrived in Java 21 |
| Shenandoah | `-XX:+UseShenandoahGC` | Low pause (OpenJDK builds) | Concurrent compaction |

### G1 in one minute
- Heap is divided into equal regions, each is Eden, Survivor, Old or Humongous.
- Young collections are stop-the-world but parallel.
- Concurrent marking finds regions with the most garbage, then **mixed collections** clean Young plus those Old regions first ("garbage first").
- If marking can't keep up, it falls back to a Full GC. Symptom in logs: "to-space exhausted" or "Pause Full".

## 5. Tuning flags that actually matter
```text
-Xms4g -Xmx4g                       # same value avoids resize pauses
-XX:MaxGCPauseMillis=200            # G1 pause goal (a goal, not a guarantee)
-XX:+HeapDumpOnOutOfMemoryError
-XX:HeapDumpPath=/var/dumps
-Xlog:gc*:file=gc.log:time,uptime   # Java 9+ unified logging
-XX:MaxMetaspaceSize=256m
-XX:MaxRAMPercentage=75             # containers: size heap from the cgroup limit
```
Do not tune blindly. Measure first (GC log, JFR), change one flag, measure again.

## 6. Reference types
| Type | Collected when | Use |
|------|----------------|-----|
| Strong | Never while reachable | Normal references |
| Soft | Memory is low | Memory-sensitive caches |
| Weak | Next GC | `WeakHashMap`, canonicalising maps |
| Phantom | After finalisation, before reclaim | Cleanup actions (`Cleaner`) |

`finalize()` is deprecated for removal. Use try-with-resources or `Cleaner`.

## 7. Memory leaks in a GC language
A leak means objects stay reachable but are never used again.
- `static` collections that only grow (caches without eviction).
- Listeners / callbacks never unregistered.
- `ThreadLocal` values in pooled threads that are never `remove()`d.
- `ClassLoader` leaks on redeploy (Metaspace OOM).
- Unclosed resources, inner class instances holding the outer class.
- A `HashMap` key whose `hashCode` changes after insert.

## 8. Debugging a production memory problem
1. Confirm the symptom: heap growth after each GC (sawtooth rising baseline), frequent Full GC, or `OutOfMemoryError: <type>`.
2. Read the OOM type: `Java heap space`, `Metaspace`, `GC overhead limit exceeded`, `unable to create native thread`.
3. Get evidence: `jcmd <pid> GC.heap_info`, `jstat -gcutil <pid> 1000`, GC log, `jcmd <pid> GC.heap_dump file.hprof`.
4. Open the dump in Eclipse MAT or VisualVM. Look at the **dominator tree** and **leak suspects** report. Find the GC root path (shortest path to GC roots) for the biggest retained set.
5. Fix the retention (bound the cache, remove the listener), then verify with a load test.

## 9. Interview answers
**Q: How does G1 differ from Parallel GC?**
Parallel maximises throughput with long stop-the-world pauses. G1 splits the heap into regions and collects the most garbage-dense ones first to meet a pause target.

**Q: When would you pick ZGC?**
Latency-sensitive services with large heaps where pauses must stay in single-digit milliseconds. You pay with some CPU and memory overhead.

**Q: Your service pauses for 2 seconds every few minutes. What do you do?**
Check the GC log for Full GC or long Young pauses. Look at heap sizing, humongous allocations, and promotion rate. Take a heap dump if old gen keeps growing. Fix allocation or retention before changing collectors.

**Q: Can `System.gc()` be relied on?**
No. It is only a hint, and it can trigger a Full GC. `-XX:+DisableExplicitGC` can ignore it.
