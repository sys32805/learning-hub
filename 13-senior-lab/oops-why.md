# OOPs, three levels of why

Interviewers rarely stop at the definition. They ask "why do we need that?", then "why that way and not the alternative?", then "what does the JVM or Spring actually do, and what does it cost?". Each chain here prepares you for all three, with one worked example per level and the question the interviewer asks next.

## How to use a chain

1. Read the **spine** (the one-line answer) and say it aloud.
2. Read the **Level 1 question** only. Answer in 30 to 60 seconds. Open the model answer and compare.
3. Open the **interviewer follow-up**. That is the Level 2 question. Repeat.
4. Finish with the **what-if**, the **trap** and the **quiz**.

A good Level 3 answer names a mechanism (for example `invokevirtual`, the class-init lock, a CGLIB subclass), states a cost, and ends the questioning. "It is more flexible" is not a Level 3 answer.

Each level has a spoken answer of about 100 words (some Level 3 answers run longer because they name a mechanism and a cost), one example, and the next question. The answer shape is the same as the rest of the lab: behaviour, mechanism, evidence, trade-off (see [Senior Lab home](13-senior-lab/README.md)).

## Concept map

```mermaid
flowchart TD
  A[Class and object] --> C01[C01 Class vs Map or struct]
  A --> C02[C02 Identity, equality, pass by value]
  A --> C03[C03 Constructors vs setters]
  A --> C04[C04 static and main]
  B[Pillars] --> C05[C05 Encapsulation]
  B --> C06[C06 Abstraction]
  B --> C07[C07 Inheritance vs composition]
  B --> C08[C08 Diamond and default methods]
  B --> C09[C09 Polymorphism and dispatch]
  D[Contracts] --> C10[C10 Abstract class vs interface]
  D --> C11[C11 final and immutability]
  D --> C12[C12 String]
  D --> C13[C13 equals and hashCode]
  D --> C14[C14 Access modifiers]
  E[Language] --> C22[C22 Generics]
  E --> C23[C23 Exceptions]
  E --> C24[C24 Inner classes, lambdas]
  E --> C25[C25 Enums]
  F[Design] --> C16[C16 SOLID and Liskov]
  F --> C26[C26 Records and sealed]
  F --> C29[C29 Patterns]
  F --> C30[C30 Thread safety]
  F --> C31[C31 clone and finalize]
  E --> C32[C32 Optional]
  E --> C33[C33 Streams]
  G[Runtime] --> C34[C34 Stack, heap and GC]
  G --> C35[C35 Threads, locks, executors]
  C30 --> C35
  C34 --> C31
  C07 --> C08
  C06 --> C09
  C03 --> C05
  C08 --> C10
  C05 --> C11
  C02 --> C13
  C09 --> C16
  C11 --> C30
```

## Chain index

| Chain | Question | Page |
|-------|----------|------|
| C01 | Why a class when a `Map`, array or struct already exists? | [Class and object](13-senior-lab/oops-why-class-object.md) |
| C02 | Why is an object separate from its class? Identity, equality, pass by value | [Class and object](13-senior-lab/oops-why-class-object.md) |
| C03 | Why constructors when setters exist? | [Class and object](13-senior-lab/oops-why-class-object.md) |
| C04 | Why `static`? Why is `main` static? | [Class and object](13-senior-lab/oops-why-class-object.md) |
| C05 | Why encapsulation if getters and setters expose everything? | [Pillars](13-senior-lab/oops-why-pillars.md) |
| C06 | Why abstraction? Why an interface with one implementation? | [Pillars](13-senior-lab/oops-why-pillars.md) |
| C07 | Why inheritance, and why "prefer composition"? | [Pillars](13-senior-lab/oops-why-pillars.md) |
| C08 | Why single class inheritance? How are diamonds resolved? | [Pillars](13-senior-lab/oops-why-pillars.md) |
| C09 | Why polymorphism? How does the JVM dispatch? | [Pillars](13-senior-lab/oops-why-pillars.md) |
| C10 | Abstract class or interface, at three levels | [Contracts](13-senior-lab/oops-why-contracts.md) |
| C11 | Why `final`? Why is `final List` not immutable? | [Contracts](13-senior-lab/oops-why-contracts.md) |
| C12 | Why is `String` immutable? | [Contracts](13-senior-lab/oops-why-contracts.md) |
| C13 | Why do `equals` and `hashCode` go together? | [Contracts](13-senior-lab/oops-why-contracts.md) |
| C14 | Why access modifiers? Does `private` stop reflection? | [Contracts](13-senior-lab/oops-why-contracts.md) |
| C16 | Why SOLID, and why Liskov? | [Design](13-senior-lab/oops-why-design.md) |
| C22 | Why generics, and why erasure? | [Language](13-senior-lab/oops-why-language.md) |
| C23 | Why checked exceptions? Why no rollback on them? | [Language](13-senior-lab/oops-why-language.md) |
| C24 | Why inner, nested, anonymous classes and lambdas? | [Language](13-senior-lab/oops-why-language.md) |
| C25 | Why enums and not constants? | [Language](13-senior-lab/oops-why-language.md) |
| C26 | Why records and sealed types, and why not Lombok? | [Design](13-senior-lab/oops-why-design.md) |
| C29 | Why design patterns, and why not an `if`? | [Design](13-senior-lab/oops-why-design.md) |
| C30 | Why is thread safety an OOPs concern? | [Design](13-senior-lab/oops-why-design.md) |
| C31 | Why avoid `clone` and `finalize`? | [Design](13-senior-lab/oops-why-design.md) |
| C32 | Why `Optional` as a return type only? | [Language](13-senior-lab/oops-why-language.md) |
| C33 | Why streams, and why carefully? | [Language](13-senior-lab/oops-why-language.md) |
| C34 | Why a stack, a heap and a garbage collector? How does a Java program leak? | [Memory and threads](13-senior-lab/oops-why-memory-threads.md) |
| C35 | Why threads, why locks and `ReentrantLock`, why thread pools? | [Memory and threads](13-senior-lab/oops-why-memory-threads.md) |

**Where the other numbers went:** the five SOLID letters (C16 to C20) are answered together in the one SOLID chain, C16. Composition over inheritance (C15) is inside C07. Spring's IoC container, proxies and singleton scope (C21, C27, C28) are Spring mechanisms, answered in C06, C07, C29 and the Spring pages. Each one-level answer on [WHY answers](03-dsa-and-interview/oops/why-answers.md) maps to a chain here:

| WHY answer | Chain |
|------------|-------|
| 1 encapsulation | C05 |
| 2 abstraction | C06, C10 |
| 3 inheritance, 13 composition | C07 |
| 4 polymorphism, 5 override vs overload, 6 method hiding | C09 |
| 7 abstract class vs interface, 25 marker interfaces | C10 |
| 8 interface plus composition | C06, C07 |
| 9 equals and hashCode | C13 |
| 10 String immutable, 11 StringBuilder | C12 |
| 12 immutable value objects, 22 immutability and concurrency | C11, C30 |
| 14 SOLID, 24 Liskov | C16 |
| 15 checked vs unchecked, 16 try-with-resources | C23 |
| 17 generics | C22 |
| 18 Optional | C32 |
| 19 streams | C33 |
| 20 multithreading | C35 (why threads, pools), C30 |
| 21 synchronized | C30 (visibility, `volatile`, happens-before), C35 (`ReentrantLock`, `wait`/`notify`) |
| 23 design patterns | C29 |

Spring-specific mechanisms (proxies, `@Transactional`, bean scopes) are explained once in the Spring pages; see [Spring Boot production scenarios](13-senior-lab/spring-boot-scenarios.md) and [Spring WHY answers](05-spring-boot/interview/why-answers.md).

## Spines only (rapid revision)

Read these fifteen minutes before an interview. Each line is the Level 1 answer in one sentence.

1. **C01:** A class gives the compiler a name and rules for a group of values, so a wrong value fails at the line that created it.
2. **C02:** The class is the blueprint, each object has its own state and identity, and `equals` is a rule you choose for "same". Java copies the reference when it passes an argument.
3. **C03:** A constructor makes an object valid from its first moment and allows `final` fields. A setter allows a half-built object.
4. **C04:** `static` means one copy per class, for things that need no object. Use it for constants and pure helpers, not for shared mutable state.
5. **C05:** Encapsulation means only the object's own methods can change its state, so the object can keep its rules true.
6. **C06:** Callers depend on what a thing does, at a boundary where the "how" can change or be faked.
7. **C07:** Inheritance ties the child to the parent's internals. Composition ties it only to the public contract.
8. **C08:** One parent class for state, many interfaces for behaviour, and fixed rules when two defaults clash.
9. **C09:** The compiler picks the method signature, the JVM picks the implementation from the object's real class.
10. **C10:** An interface is a contract any type can sign. An abstract class is a partial implementation with state for one family.
11. **C11:** `final` fixes the reference, not the object. Final fields get a thread-safety guarantee after construction.
12. **C12:** An immutable `String` can be pooled, cached as a key and trusted after a check.
13. **C13:** `hashCode` finds the bucket and `equals` compares inside it, so equal objects need equal hashes.
14. **C14:** Access levels keep the public promise small. `private` stops mistakes, not reflection on your own classes.
15. **C16:** SOLID keeps each change in one place. Liskov: a child must work wherever the parent is expected.
16. **C22:** Generics catch type errors at compile time. Erasure kept old binaries working, at the cost of run-time type information.
17. **C23:** Checked exceptions force a decision. Spring rolls back on unchecked ones only, by default.
18. **C24:** Inner classes and lambdas capture context. Inner classes also hold the outer object.
19. **C25:** An enum is a closed, type-checked set of instances. Store it in a database by name, not by position.
20. **C26:** Records are shallowly immutable data carriers. Sealed types close a hierarchy, and Java 21 checks switches over them.
21. **C29:** A pattern is worth it when the same change keeps happening.
22. **C30:** A shared object must protect its own state. A volatile write happens-before the read that sees it, so earlier writes become visible too. Spring singletons are shared by every request thread.
23. **C31:** `clone` skips the constructor and copies shallowly. `finalize` may never run. Use copy constructors and try-with-resources.
24. **C32:** `Optional` puts "maybe no result" in a return type. Not for fields, parameters or collections.
25. **C33:** Streams are lazy and single-use. Parallel streams share one pool, so never block in them.
26. **C34:** Frames live on the stack, objects on the heap, and the GC frees what no root reaches. A leak is something reachable that you no longer need, such as a static map without eviction.
27. **C35:** Threads overlap waiting and use cores. Shared state needs a lock or an atomic. A pool needs a bounded queue.

## Revise the basics first

[OOPs home](03-dsa-and-interview/oops/README.md), [WHY answers (one level)](03-dsa-and-interview/oops/why-answers.md), [Pillars](03-dsa-and-interview/oops/pillars.md), [Class, object, constructor](03-dsa-and-interview/oops/class-object-constructor.md).

## Check yourself

```quiz
Q: In a chain, which statement is a Level 3 answer to "why use polymorphism"?
- It makes the code more flexible.
- It is one of the four pillars of OOPs.
+ The JVM looks up the method in the actual class's method table at run time, and the JIT inlines call sites that see only one or two types, so the cost is small.
- Because Java is an object-oriented language.
? A Level 3 answer names a mechanism and a cost. The other options restate the definition or use a vague word.
```
