# Senior Lab: Java and Spring Boot, learn by doing

This track is for an experienced engineer who already ships software, possibly in .NET, Node, Python or Go, and now needs to be convincing in a senior Java and Spring Boot interview.

Every page uses the same loop:

1. **Predict.** Read the scenario or code and commit to an answer before you look.
2. **Check.** Click an option in the quiz or open the model answer.
3. **Break it.** Change one thing and ask what happens now (the "Variations" blocks).
4. **Say it out loud.** Practise the 60-second spoken answer.

## Your progress

<div id="hub-progress"></div>

Use the **Mark this topic as done** button at the top of each page. Progress is stored in your browser only.

## Pages

| Page | What you practise |
|------|-------------------|
| [Java bridge](13-senior-lab/java-bridge.md) | Mapping from .NET, Node and Python to Java and Spring, plus the Java gotchas that catch experienced people |
| [Spring Boot production scenarios](13-senior-lab/spring-boot-scenarios.md) | Real failure cases: proxies, transactions, JPA, connection pools, async, config |
| [Production debugging drills](13-senior-lab/production-debugging.md) | High CPU, OOM, deadlock, slow endpoint, with the exact commands |
| [OOPs, three levels of why](13-senior-lab/oops-why.md) | Hub for 27 why-chains (C01 to C35, with gaps): each concept asked three levels deep, with an example and the interviewer follow-up at every level |
| [Why: class, object, constructor](13-senior-lab/oops-why-class-object.md) | C01 to C04: class vs Map, identity and pass by value, constructors, static and `main` |
| [Why: the pillars](13-senior-lab/oops-why-pillars.md) | C05 to C09: encapsulation, abstraction, inheritance vs composition, diamonds, dispatch |
| [Why: contracts, final, String](13-senior-lab/oops-why-contracts.md) | C10 to C14: abstract class vs interface, `final` and immutability, `String`, `equals`/`hashCode`, access modifiers and reflection |
| [Why: generics, exceptions, streams](13-senior-lab/oops-why-language.md) | C22 to C25, C32, C33: generics and erasure, checked exceptions and `@Transactional`, inner classes and lambdas, enums, `Optional`, streams |
| [Why: SOLID, patterns, threads](13-senior-lab/oops-why-design.md) | C16, C26, C29 to C31: SOLID and Liskov, records and sealed types, patterns, thread safety and happens-before, `clone` and `finalize` |
| [Why: JVM memory, threads, locks](13-senior-lab/oops-why-memory-threads.md) | C34, C35: stack, heap, GC and leaks; why threads, `ReentrantLock`, `wait`/`notify`, thread pools |

## How a senior answer sounds

Interviewers at senior level rarely want a definition. They want this shape:

1. **Behaviour:** what happens, in one sentence.
2. **Mechanism:** why it happens (proxy, pool, memory model, and so on).
3. **Evidence:** how you would confirm it (log, metric, thread dump, test).
4. **Fix and trade-off:** what you would change and what it costs.

```mermaid
flowchart LR
  A[Behaviour] --> B[Mechanism] --> C[Evidence] --> D[Fix and trade-off]
```

Related notes: [Spring WHY answers](05-spring-boot/interview/why-answers.md), [Concurrency deep dive](03-dsa-and-interview/concepts/concurrency-deep-dive.md), [12-week plan](12-career/README.md).
