# JVM internals

**Level:** SDE-2 / SDE-3 (senior Java loop)  
**Related:** [Garbage collection](03-dsa-and-interview/concepts/garbage-collection.md) · [Java memory model](03-dsa-and-interview/concepts/java-memory-model.md) · [Object & memory basics](03-dsa-and-interview/oops/object-memory.md) · [Senior Java Q&A bank](03-dsa-and-interview/concepts/java-senior-qa-bank.md)

---

## 1. Big picture

Source (`.java`) is compiled by `javac` to bytecode (`.class`). The JVM loads classes, verifies them, then runs them: first interpreted, then compiled to native code by the JIT for hot methods.

```text
.java --javac--> .class --ClassLoader--> Method Area (Metaspace)
                                   |
                     Execution engine: Interpreter + JIT (C1/C2) + GC
                                   |
                     Runtime data areas: Heap, Thread stacks, PC regs, Native stacks
```

---

## 2. Class loading

Steps: **Loading** (read bytes, create `Class` object) -> **Linking** (verify, prepare = allocate statics with default values, resolve symbolic references) -> **Initialization** (run static initializers and static field assignments, in textual order).

Built-in loaders (Java 9+):

| Loader | Loads | Notes |
|--------|-------|-------|
| Bootstrap | `java.base` and core modules | Native, `getClassLoader()` returns `null` |
| Platform (was Extension) | Other JDK modules | Parent of app loader |
| Application (System) | Classpath | `-cp` / `-classpath` |

**Parent delegation:** a loader first asks its parent. Only if the parent cannot find the class does it try itself. Reason: core classes like `java.lang.String` cannot be replaced by a class on your classpath, and a class has one identity per loader.

A class is identified by **(fully qualified name, defining class loader)**. The same `.class` loaded by two loaders gives two unrelated types. That is the cause of odd `ClassCastException: X cannot be cast to X` in app servers, OSGi and hot-reload tools.

**Q1. `ClassNotFoundException` vs `NoClassDefFoundError`?**  
`ClassNotFoundException` is a checked exception thrown by explicit loading (`Class.forName`, `ClassLoader.loadClass`) when the class is not on the classpath. `NoClassDefFoundError` is an `Error` thrown by the JVM when a class was present at compile time but is missing or failed to initialise at runtime. A common hidden cause is an earlier `ExceptionInInitializerError`: the first access shows the real exception, later accesses show only `NoClassDefFoundError: Could not initialize class X`.

**Q2. When is a class initialised?**  
On first active use: `new`, static method call, static field access (not a compile-time constant), `Class.forName` with initialize=true, subclass initialization (superclass first), or the main class at startup. Referencing a `static final` compile-time constant does not trigger initialisation because the value is inlined. Initialisation is thread-safe: the JVM holds a per-class init lock, which is why the initialization-on-demand holder singleton works.

**Q3. Can you write a custom class loader? Why?**  
Yes, by extending `ClassLoader` and overriding `findClass` (keep delegation). Uses: plugin isolation, loading encrypted or remote classes, hot reload, running two versions of a library side by side (Tomcat gives each webapp its own loader). Risk: a leaked reference to a class from a dropped loader keeps the whole loader and all its classes in Metaspace.

---

## 3. Runtime data areas

| Area | Per | Holds | Failure |
|------|-----|-------|---------|
| Heap | JVM | Objects, arrays | `OutOfMemoryError: Java heap space` |
| Metaspace | JVM | Class metadata (native memory since Java 8, replaced PermGen) | `OutOfMemoryError: Metaspace` |
| Thread stack | Thread | Frames: locals, operand stack, return address | `StackOverflowError`, or `unable to create native thread` |
| PC register | Thread | Current bytecode address | - |
| Native method stack | Thread | JNI frames | - |
| Code cache | JVM | JIT-compiled machine code | `CodeCache is full` warning, JIT stops |
| Direct memory | JVM | `ByteBuffer.allocateDirect`, NIO, Netty | `OutOfMemoryError: Direct buffer memory` |

Primitive locals and references live in the stack frame. Objects always live on the heap (escape analysis may remove the allocation, see JIT section). Static fields live with the `Class` object (on the heap in modern JVMs).

**Q4. Is the string pool in heap?**  
Yes since Java 7 (moved out of PermGen). Interned strings are normal heap objects referenced from a native string table. `-XX:StringTableSize` tunes the bucket count. `String.intern()` returns the pooled instance. Literals are interned automatically at class load. Strings built at runtime are not, unless you call `intern()`.

**Q5. What does the JVM do at `new Foo()`?**  
Ensure `Foo` is loaded and initialised, allocate memory (usually a thread-local bump-pointer in a TLAB), zero the memory, set the object header, run constructors (superclass chain first), return the reference. A TLAB (Thread Local Allocation Buffer) lets threads allocate without locking.

---

## 4. Object layout

On 64-bit HotSpot an object has a **header** (mark word 8 bytes + class pointer 4 bytes with compressed class pointers), then fields, then padding to an 8-byte boundary.

- Mark word stores identity hash, GC age, lock state (unlocked, biased in old JVMs, thin lock, inflated monitor).
- **Compressed oops** (`-XX:+UseCompressedOops`, default when heap is below about 32 GB) store references in 4 bytes. Going above ~32 GB heap silently disables it, so a 40 GB heap can hold fewer objects than a 31 GB one.
- An empty `Object` is 16 bytes. `Integer` is 16 bytes. An `int[0]` is 16 bytes. A `String` of "abc" costs the `String` object plus a `byte[]` (compact strings since Java 9 use Latin-1 when possible).

Inspect with the JOL tool (`org.openjdk.jol:jol-core`):

```java
System.out.println(ClassLayout.parseInstance(new Object()).toPrintable());
```

**Q6. Why is `List<Integer>` heavy compared with `int[]`?**  
Each element is a reference (4 or 8 bytes) to a boxed `Integer` object (16 bytes), so about 20+ bytes per value against 4, plus poor cache locality because the objects are scattered on the heap. For hot numeric paths use primitive arrays or primitive collections (fastutil, Eclipse Collections).

---

## 5. Execution engine and JIT

The interpreter starts immediately. The JVM counts method invocations and loop back-edges. Hot code is compiled:

- **C1** (client compiler): fast compile, light optimisation, adds profiling.
- **C2** (server compiler): slow compile, aggressive optimisation using the profile.
- **Tiered compilation** (default): interpreter -> C1 with profiling -> C2. `-XX:-TieredCompilation` disables it.

Key optimisations:

| Optimisation | What it does |
|--------------|-------------|
| Inlining | Copies small/hot callee into caller. Enables everything else. Limited by `-XX:MaxInlineSize`, `-XX:FreqInlineSize` |
| Escape analysis | If an object does not escape a method, allocate on registers (scalar replacement) or elide locks |
| Lock elision / coarsening | Removes locking on non-escaping objects, merges adjacent lock regions |
| Loop unrolling, range-check elimination | Faster array loops |
| Devirtualisation | If profiling shows one receiver type, call is direct (with a guard) |
| Deoptimisation | If an assumption breaks (new subclass loaded), code reverts to interpreter and recompiles |

**Q7. Why do Java benchmarks need warm-up?**  
Early iterations run in the interpreter or C1 code. Steady-state numbers appear only after C2 compiles the hot paths. A naive `System.nanoTime()` loop also lets the JIT remove dead code. Use JMH, which handles warm-up, forks and blackholes results.

**Q8. Is Java slower at startup, and what are the fixes?**  
Yes. Class loading, interpretation and JIT warm-up all cost time. Options: Class Data Sharing (`-XX:SharedArchiveFile`, AppCDS), CRaC (checkpoint/restore), GraalVM native image (AOT, no JIT, lower peak throughput, closed-world constraints on reflection), and in Spring Boot 3 AOT processing.

---

## 6. Reference types

| Type | Collected when | Typical use |
|------|----------------|-------------|
| Strong | Never while reachable | Normal references |
| `SoftReference` | Before OOM, based on memory pressure | Memory-sensitive caches |
| `WeakReference` | At next GC if only weakly reachable | `WeakHashMap`, canonicalising maps, listeners |
| `PhantomReference` | After finalisation, `get()` always null | Cleanup actions (`Cleaner`), replaces `finalize()` |

`finalize()` is deprecated for removal (Java 18, JEP 421). It delays collection, runs on an unpredictable thread and can resurrect objects. Use try-with-resources or `java.lang.ref.Cleaner`.

**Q9. Why is `WeakHashMap` risky as a cache?**  
Entries vanish whenever the key is only weakly reachable, which is not related to how useful the entry is. Also, if the value strongly references its key, the entry is never removed. Use Caffeine with size and time bounds for caching.

---

## 7. `OutOfMemoryError` types and first response

| Message | Meaning | First checks |
|---------|---------|--------------|
| `Java heap space` | Live set does not fit `-Xmx`, or leak | Heap dump, dominator tree, GC log trend |
| `GC overhead limit exceeded` | More than ~98% time in GC recovering under ~2% | Same as above, heap too small or leak |
| `Metaspace` | Too many classes, class loader leak, heavy proxies/reflection | `jcmd <pid> VM.classloader_stats`, `-XX:MaxMetaspaceSize` |
| `unable to create native thread` | OS thread limit or native memory exhausted | `ulimit -u`, thread count via `jstack`, thread stack size `-Xss` |
| `Direct buffer memory` | NIO/Netty buffers leaked | `-XX:MaxDirectMemorySize`, Netty leak detector |
| `Requested array size exceeds VM limit` | Array near `Integer.MAX_VALUE` | Chunk the data |
| Container `OOMKilled` (exit 137) | Process memory (heap + metaspace + threads + direct) exceeded cgroup limit | Not a Java OOM. Set `-XX:MaxRAMPercentage`, leave headroom |

---

## 8. Common JVM flags

```text
-Xms2g -Xmx2g                      # fixed heap, avoids resize pauses
-XX:MaxRAMPercentage=75            # container-aware sizing (preferred in Kubernetes)
-XX:+UseG1GC                       # default since Java 9
-XX:MaxGCPauseMillis=200           # G1 pause goal, not a guarantee
-XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/dumps
-XX:+ExitOnOutOfMemoryError        # let the orchestrator restart a sick pod
-Xss512k                           # thread stack size
-XX:MaxMetaspaceSize=256m
-Xlog:gc*:file=gc.log:time,uptime,level,tags   # unified logging (Java 9+)
-XX:+UnlockDiagnosticVMOptions -XX:+PrintFlagsFinal   # list effective flags
```

**Q10. Why set `-Xms` equal to `-Xmx` in production?**  
It avoids heap resizing pauses and makes memory use predictable for capacity planning. Trade-off: the process holds the full memory from the start. With containers, make sure `Xmx` plus non-heap (metaspace, threads, code cache, direct) fits under the container limit, usually heap at 60-75% of the limit.

---

## 9. Diagnosing a running JVM

| Tool | Use |
|------|-----|
| `jps` / `jcmd` | Find pids, run diagnostic commands (`jcmd <pid> help`) |
| `jstack <pid>` / `jcmd <pid> Thread.print` | Thread dump: deadlocks, blocked threads, hot loops. Take 3 dumps 5-10 s apart |
| `jstat -gcutil <pid> 1000` | Live GC stats: S0, S1, E, O, M, YGC, FGC, GCT columns |
| `jmap -histo:live <pid>` | Class histogram (triggers a full GC with `live`) |
| `jcmd <pid> GC.heap_dump file.hprof` | Heap dump for Eclipse MAT / VisualVM |
| JFR: `jcmd <pid> JFR.start duration=60s filename=rec.jfr` | Low overhead production profiling: allocation, locks, GC, I/O, method samples. Open in JDK Mission Control |
| `async-profiler` | CPU/alloc/lock flame graphs with low safepoint bias |
| `jcmd <pid> VM.native_memory` | Native memory tracking when started with `-XX:NativeMemoryTracking=summary` |

Workflow for a high-CPU pod: `top -H -p <pid>` to find the hot thread id, convert to hex, find `nid=0x...` in the thread dump, read the stack. For a slow service, JFR or async-profiler flame graph first, then GC logs.

**Q11. How do you find a memory leak in production?**  
Confirm the trend first: old-gen usage after full GC keeps climbing (GC log or `jstat`). Take two class histograms or heap dumps some time apart. Open the dump in MAT, use the leak suspects report and dominator tree, follow "path to GC roots" excluding weak refs. Typical culprits: static collections, unbounded caches, `ThreadLocal` in pooled threads, listeners never removed, class loader leaks after redeploys, connection or statement objects not closed.

**Q12. How do you find a deadlock?**  
`jstack` prints "Found one Java-level deadlock" with the lock cycle. Programmatically use `ThreadMXBean.findDeadlockedThreads()`. Fix by consistent lock ordering, `tryLock` with timeout, or reducing lock scope.

---

## Trick questions

**Q13. Does Java pass by reference?**  
No. Always by value. For objects the value is the reference, so the callee can mutate the object but cannot repoint the caller's variable.

**Q14. Can a `StackOverflowError` be caught?**  
Syntactically yes, but the thread is in a bad state and recovery is unreliable. Fix the recursion (convert to iteration or raise `-Xss` only as a stopgap).

**Q15. Does `System.gc()` force a collection?**  
It is a request. HotSpot normally honours it with a full GC unless `-XX:+DisableExplicitGC`. Avoid it. RMI and direct buffers can call it internally.

**Q16. Is the heap always where objects live?**  
Logically yes. With escape analysis a non-escaping object can be scalar-replaced and never allocated. Large objects may go straight to old gen (humongous in G1).

---

## Say this in 60 seconds

Classes load through delegating loaders and are identified by name plus loader. The heap holds objects, Metaspace holds class metadata in native memory, each thread has its own stack. The JVM interprets first and uses tiered C1/C2 JIT with inlining and escape analysis. Memory problems are diagnosed with GC logs, heap dumps (MAT) and JFR. Containers need `MaxRAMPercentage` and headroom for non-heap memory.

**Next:** [Garbage collection](03-dsa-and-interview/concepts/garbage-collection.md)
