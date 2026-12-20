# OOPs, three levels of why

Interviewers rarely stop at the definition. They ask "why do we need that?", then "why that way and not the alternative?", then "what does the JVM or Spring actually do, and what does it cost?". Each chain here prepares you for all three, with one worked example per level and the question the interviewer asks next.

## How to use a chain

1. Read the **spine** (the one-line answer) and say it aloud.
2. Read the **Level 1 question** only. Answer in 30 to 60 seconds. Open the model answer and compare.
3. Open the **interviewer follow-up**. That is the Level 2 question. Repeat.
4. Finish with the **what-if**, the **trap** and the **quiz**.

A good Level 3 answer names a mechanism (for example `invokevirtual`, the class-init lock, a CGLIB subclass), states a cost, and ends the questioning. "It is more flexible" is not a Level 3 answer.

Each level has a spoken answer of at most 90 words, one example, and the next question. The answer shape is the same as the rest of the lab: behaviour, mechanism, evidence, trade-off (see [Senior Lab home](13-senior-lab/README.md)).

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
  C07 --> C08
  C06 --> C09
  C03 --> C05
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

More chains (`final`, `String`, `equals`/`hashCode`, access modifiers, SOLID, generics, records) will be added to this track in later batches. Spring-specific mechanisms (proxies, `@Transactional`, bean scopes) are explained once in the Spring pages; see [Spring Boot production scenarios](13-senior-lab/spring-boot-scenarios.md) and [Spring WHY answers](05-spring-boot/interview/why-answers.md).

## Spines only (rapid revision)

Read these ten minutes before an interview. Each line is the Level 1 answer in one sentence.

1. **C01:** A class gives the compiler a name and rules for a group of values, so a wrong value fails at the line that created it.
2. **C02:** The class is the blueprint, each object has its own state and identity, and `equals` is a rule you choose for "same". Java copies the reference when it passes an argument.
3. **C03:** A constructor makes an object valid from its first moment and allows `final` fields. A setter allows a half-built object.
4. **C04:** `static` means one copy per class, for things that need no object. Use it for constants and pure helpers, not for shared mutable state.
5. **C05:** Encapsulation means only the object's own methods can change its state, so the object can keep its rules true.
6. **C06:** Callers depend on what a thing does, at a boundary where the "how" can change or be faked.
7. **C07:** Inheritance ties the child to the parent's internals. Composition ties it only to the public contract.
8. **C08:** One parent class for state, many interfaces for behaviour, and fixed rules when two defaults clash.
9. **C09:** The compiler picks the method signature, the JVM picks the implementation from the object's real class.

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
