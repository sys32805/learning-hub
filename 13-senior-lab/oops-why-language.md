# Why: generics, exceptions, inner classes and lambdas, enums, Optional, streams

Part of [OOPs, three levels of why](13-senior-lab/oops-why.md). Code on this page was compiled and run on JDK 25.0.3 unless marked otherwise. Where behaviour depends on the Java version, the version is named.

---

## C22. Why generics, and why erasure?

**Spine:** Generics move type errors from run time to compile time. Erasure keeps the old binaries working, and it is the source of most generics limits.

**Analogy:** A labelled shelf ("tea only") checked at the shop door, but the labels are removed from the boxes before shipping. **Breaks at:** the labels are gone at run time, so anything that bypasses the shop door is not stopped.

### Level 1: Why generics at all?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Before Java 5 a collection held `Object`, so you cast on every read and a wrong cast failed at run time. With `List<String>` the compiler rejects a wrong add and writes the cast for you.

**Example:**

```java
List raw = new ArrayList();
raw.add(42);
String s = (String) raw.get(0);      // ClassCastException at run time

List<String> names = new ArrayList<>();
names.add(42);                       // compile error: int cannot be converted to String
```

**Interviewer follows up:** "Why can't I write `new T[10]` or `list instanceof List<String>`?"

</details>

### Level 2: Why erasure, and what does it forbid?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Java 5 had to run on old JVMs and keep old libraries linkable, so the compiler checks the types and then erases them: `List<String>` and `List<Integer>` are both `List` at run time. Run on JDK 25.0.3: `new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass()` is `true`. Consequences: no `new T[]`, no `instanceof List<String>`, no overloads that differ only in type arguments, and no primitives as type arguments.

**Why no `new T[]`:** Arrays are *reified* (an array knows its element type at run time) and *covariant* (a `String[]` is an `Object[]`), and every store is checked. Generics are *erased* and *invariant*. After erasure, `new T[n]` would be `new Object[n]`, so the array could not check what is stored in it, and a `List<String>[]` could be filled with a `List<Integer>` and fail much later. The compiler refuses with "generic array creation" (run on JDK 25.0.3). The array check itself: storing an `Integer` into a `String[]` viewed as `Object[]` threw `ArrayStoreException`. This is why `ArrayList` keeps an `Object[]` inside and casts on read. If you need one, use a `List<T>`, or `(T[]) new Object[n]` with a documented unchecked warning, or `Array.newInstance(type, n)` when a `Class<T>` is passed in.

**Example:** The compiler adds a bridge method when a class implements `Comparable<Money>`, so that the erased `compareTo(Object)` still exists and forwards to your `compareTo(Money)`.

**Interviewer follows up:** "So can the type safety be broken at run time?"

</details>

### Level 3: What is heap pollution, and what are wildcards for?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Yes. Mixing raw and generic types puts a wrong object into a typed list, and the error appears later at the read, far from the cause. Run on JDK 25.0.3: after `((List) strings).add(1)`, `String z = strings.get(0)` throws `ClassCastException` at the read. Wildcards describe what a method needs. `List<? extends Number>` is a producer: you can read `Number`s and add nothing (except `null`). `List<? super Integer>` is a consumer: you can add `Integer`s and read only `Object`. The rule is PECS: producer extends, consumer super. `List<?>` means "a list of something" and `List<Object>` means "a list that takes any object". They are different types: a `List<String>` is not a `List<Object>`.

**Bounded type parameters:** A wildcard describes a parameter. A bound restricts a type variable so that you can call its methods:

```java
static <T extends Comparable<? super T>> T max(List<T> xs) {
    T best = xs.get(0);
    for (T x : xs) if (x.compareTo(best) > 0) best = x;   // compareTo is allowed because of the bound
    return best;
}
```

Without the bound, `T` is only an `Object` and `compareTo` does not compile. After erasure, `T` becomes its first bound (`Comparable`), not `Object`. The `? super T` form also accepts a class whose `compareTo` is declared in a parent, for example a `java.sql.Timestamp`, which extends `java.util.Date` and so is `Comparable<Date>`. `Collections.max` uses the same idea. Several bounds are written `<T extends Number & Comparable<T>>`, with the class first.

**Example (run on JDK 25.0.3):** one method works for any comparable type, including your own.

```java
record Price(long paise) implements Comparable<Price> {
    public int compareTo(Price o) { return Long.compare(paise, o.paise); }
}

max(List.of(3, 9, 4));                                          // 9
max(List.of("upi", "card", "wallet"));                          // wallet (alphabetical)
max(List.of(new Price(500), new Price(1200), new Price(800)));  // Price[paise=1200]

record Seat(String code) { }                                    // not Comparable
max(List.of(new Seat("A1")));   // compile error: method max cannot be applied to given types
                                //   (inference variable has incompatible bounds: Comparable<? super T> vs Seat)
```

The bound moves the error to compile time. Without it you would cast to `Comparable` inside the method, and a `Seat` would fail with `ClassCastException` at run time.

**Spring and Jackson link:** Because the type is erased, `restTemplate.getForObject(url, List.class)` cannot know the element type. Spring uses `ParameterizedTypeReference<List<Order>>` and Jackson uses `TypeReference<List<Order>>`: an anonymous subclass keeps the type argument in its class metadata, which erasure does not remove.

**Production failure:** A JSON list read as `List.class` gives `LinkedHashMap` elements, and the `ClassCastException` to `Order` appears at the first use, not at parsing.

**Interviewer follows up:** "`List<Object>` against `List<?>` against `List<? extends Number>`?" *`List<Object>` accepts adds of any object, but only a list that is exactly of `Object`. `List<?>` is read-only in practice and takes any list. `List<? extends Number>` takes a list of any `Number` subtype and is read-only.*

</details>

**What-if:** Declare `static <T> void copy(List<? super T> dst, List<? extends T> src)`. Predict what compiles. *Reading from `src` and adding to `dst`. Swapping the two wildcards fails to compile.*

**Trap:** "Generics exist at run time." The class does not keep type arguments, except in signatures that reflection can read, such as a field's declared type or a superclass.

**When not to:** Do not add type parameters that are used once. A method that accepts `List<?>` is simpler than `<T> void f(List<T> l)` when `T` is not needed.

**Pushback:** *Interviewer: "C# has reified generics, so Java is wrong."* Reply: "It is a trade-off. Reified generics need the VM to know them, which Java skipped to keep migration compatibility. The cost is the limits above."

**If you come from:** C# generics are reified (`typeof(T)` works, `new T[]` works). TypeScript generics are also erased. Python type hints are not enforced.

**Version line:** Generics and erasure: Java 5. Diamond `<>`: Java 7. `var`: Java 10.

**Revise the basics:** [Generics interview](03-dsa-and-interview/oops/generics-interview.md).

```quiz
Q: What does this print?
> System.out.println(new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass());
- false
+ true
- Compile error
- It depends on the JVM
? Both are ArrayList at run time. Type arguments are erased.

Q: In which place does the failure appear?
> List<String> strings = new ArrayList<>();
> ((List) strings).add(1);
> String z = strings.get(0);
- At the add call
+ At the get call, where the compiler's cast to String fails with ClassCastException
- Nowhere, it prints 1
- At compile time
? The add of a raw type compiles with a warning. The cast inserted by the compiler fails when the value is read.

Q: A method only reads Numbers out of a list and never adds. Which parameter type fits PECS?
- List<Number>
- List<? super Number>
+ List<? extends Number>
- List<Object>
? Producer extends. The method can then accept List<Integer> and List<Double> too.

Q: Why does this not compile, and what fixes it?
> static <T> T max(List<T> xs) { T b = xs.get(0); for (T x : xs) if (x.compareTo(b) > 0) b = x; return b; }
- Generic methods cannot return T
- List<T> must be List<? extends T>
+ T has no bound, so it is only an Object and has no compareTo. Declare <T extends Comparable<? super T>>
- compareTo needs a cast to Integer
? A bound lets the method call the bound's methods, and erasure replaces T with the bound.
```

---

## C23. Why checked exceptions? Why does `@Transactional` not roll back on them?

**Spine:** Checked exceptions force the caller to deal with failures that can be recovered. Spring rolls back on unchecked exceptions only by default, so a checked failure can commit half a transaction.

**Analogy:** A cashier who must either handle a declined card or hand it to a manager, against a power cut that nobody plans for at the till. **Breaks at:** a checked exception tends to be handled at the wrong level, or swallowed to make the compiler stop complaining.

### Level 1: What are the two kinds, and why force handling?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `Exception` subclasses other than `RuntimeException` are checked: the compiler requires `catch` or `throws`. They are meant for failures a caller can reasonably recover from, such as a missing file or a declined payment. `RuntimeException` and `Error` are unchecked, for programming mistakes (`NullPointerException`) and conditions you cannot fix (`OutOfMemoryError`).

**Example:**

```java
class PaymentDeclinedException extends Exception { }            // checked: caller must decide
void pay(Money m) throws PaymentDeclinedException { /* ... */ }

class InvalidStateException extends RuntimeException { }        // unchecked: a bug
```

**Interviewer follows up:** "Many people dislike checked exceptions. Why?"

</details>

### Level 2: What is the criticism, and what did frameworks do?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** They leak implementation: `throws SQLException` on a service method tells callers about the database. They break lambdas, because `Function` cannot throw a checked exception. They invite empty `catch` blocks. Spring answers by translating low-level exceptions into the unchecked `DataAccessException` hierarchy, so the service layer does not name JDBC or Hibernate.

**Example:**

```java
try (var in = Files.newInputStream(path)) { /* ... */ }
catch (IOException e) { throw new UncheckedIOException(e); }   // wrap, keep the cause
```

Never write `catch (Exception e) { }` or log and rethrow the same exception at every layer.

**Interviewer follows up:** "How do try-with-resources and suppressed exceptions work?"

</details>

### Level 3: What is suppression, and why does `@Transactional` ignore checked exceptions?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** In try-with-resources, resources close in reverse order. If the body throws and `close()` also throws, the body's exception stays primary and the close exception is attached to it (`getSuppressed()`). Run on JDK 25.0.3 with two resources whose `close()` both throw: the primary message was "body", with two suppressed exceptions, the first from resource 2. With a manual `finally`, the close exception would replace the body's exception and hide the cause.

**Spring:** By default `@Transactional` rolls back on `RuntimeException` and `Error`, and commits on checked exceptions. The rule follows the EJB convention where a checked exception was a business outcome, not a failure. To roll back on a checked exception, write `@Transactional(rollbackFor = PaymentDeclinedException.class)`.

**Production failure:** A service saves the order row, then throws a checked `PaymentDeclinedException`. The default settings commit the order row, and the order exists with no payment. A second trap: catching the exception inside the transactional method and returning normally also commits, because the proxy never sees the exception.

**The rollback-only trap (Spring behaviour, not executed here):** An outer `@Transactional` method calls a method on another `@Transactional` bean (default propagation `REQUIRED`, so it joins the same transaction). The inner method throws a `RuntimeException`. The inner proxy sees it and marks the shared transaction *rollback-only*. The outer method catches the exception and returns normally. At commit, Spring sees the rollback-only mark and throws `UnexpectedRollbackException` ("Transaction silently rolled back because it has been marked as rollback-only"). The caller thinks the order was saved, and nothing is. Fixes: let the exception propagate, or give the inner method `REQUIRES_NEW` so its failure rolls back only its own transaction. The mechanism is explained once in [Internals and @Transactional](05-spring-boot/interview/transactional-and-internals.md).

**Interviewer follows up:** "What does `finally` do with a `return`?" *A `return` in `finally` replaces the result and discards an exception thrown in the `try`. Never return from `finally`.*

</details>

**What-if:** Change `PaymentDeclinedException` to extend `RuntimeException`. Predict the transaction. *It rolls back with the default settings.*

**Trap:** "Checked exceptions are always better, because the compiler helps." The compiler helps only while they are handled at the right level.

**When not to:** Do not use exceptions for normal control flow such as "user not found" in a hot path. Return `Optional` or a result type.

**Pushback:** *Interviewer: "Wrap everything in RuntimeException and move on."* Reply: "That is fine at an API boundary. Keep the cause (`new X(msg, e)`) and say in the Javadoc what the caller may recover from."

**If you come from:** C#, Python, JavaScript and Kotlin have no checked exceptions. Java is the outlier, and that is why wrapping is common.

**Version line:** try-with-resources: Java 7. Using an existing effectively final variable as a resource, `try (res)`: Java 9. Spring rollback rule: [Transaction rollback rules](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html).

**Revise the basics:** [Exception handling](03-dsa-and-interview/oops/02-exception-handling.md), [Exceptions tricks](03-dsa-and-interview/oops/exceptions-tricks.md).

```quiz
Q: A @Transactional method saves a row and then throws a checked Exception, with default settings. What happens to the row?
- It is rolled back
+ It is committed, because the default rollback rule covers only RuntimeException and Error
- It is rolled back only if the method is public
- The proxy rethrows it as unchecked and rolls back
? Use rollbackFor to include checked exceptions.

Q: An outer @Transactional method catches a RuntimeException thrown by an inner @Transactional bean (REQUIRED) and returns normally. What happens at commit?
- The outer transaction commits normally
+ UnexpectedRollbackException, because the shared transaction was marked rollback-only by the inner call
- The inner changes alone are rolled back
- Spring retries the inner method
? Both methods share one transaction, and it cannot be committed once marked rollback-only. REQUIRES_NEW on the inner method separates them.

Q: In try-with-resources, the body throws A and close() throws B. What does the caller see?
- B, with A lost
+ A, with B available through getSuppressed()
- Both, as a chained cause
- Neither
? try-with-resources keeps the body exception as primary and suppresses the close exceptions.

Q: Which is the best practice when wrapping a checked exception?
- Throw new RuntimeException() with no message
- Swallow it and log nothing
+ Wrap it and pass the original as the cause
- Re-throw it as Error
? The cause keeps the stack trace of the real failure.
```

---

## C24. Why inner, nested, anonymous classes and lambdas?

**Spine:** They group a helper type next to the code that uses it and let it capture context. The price is a hidden reference to the outer object, which can keep it alive.

**Analogy:** A staff badge that also carries a key to the head office. Lose the badge and the office door is open. **Breaks at:** in code the "key" is a reference, so the leak is memory, not security.

### Level 1: What are the kinds?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A static nested class is a normal class placed inside another for grouping. An inner (non-static) class belongs to an instance of the outer class and can use its fields. An anonymous class is an inner class without a name, created inline. A lambda is a short way to write an object of a functional interface.

**Example:**

```java
class Order {
    private final List<String> items = new ArrayList<>();
    static class Builder { /* no link to an Order */ }
    class Line { String first() { return items.get(0); } }     // uses the outer Order's field
}
```

**Interviewer follows up:** "Is there a cost to the inner class?"

</details>

### Level 2: What is the hidden reference?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A non-static inner class holds a reference to the outer instance (the compiler adds a field, `this$0`). As long as the inner object lives, the outer object cannot be collected. Handing a `Line` to a long-lived cache keeps the whole `Order`. The same applies to anonymous classes created in an instance method. Since JDK 18, javac leaves out the field if the inner class never uses the outer instance, but do not depend on it. Make the class `static` unless you need the outer instance.

**Example:** An Android-style listener registered in a static list keeps the whole activity alive. On the server the equivalent is a callback stored in a long-lived registry.

**Interviewer follows up:** "Is a lambda just a shorter anonymous class?"

</details>

### Level 3: How do lambdas differ, and why must captured variables be effectively final?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A lambda is compiled to an `invokedynamic` call, and the JVM creates the object at first use. Not a separate `.class` file for each lambda, as with anonymous classes. Inside a lambda, `this` is the enclosing instance. Inside an anonymous class, `this` is the anonymous object (run on JDK 25.0.3: `this.getClass().getName()` printed `T$1`). A lambda that does not capture anything can be a single shared instance. Captured local variables are copied into the lambda object, so if the variable could change, the copy and the original would disagree. That is why they must be final or effectively final.

**Nestmates:** Before Java 11, an outer class reaching a private member of an inner class needed a compiler-generated accessor method. Since Java 11 ([JEP 181](https://openjdk.org/jeps/181)), nest-based access lets them reach each other's private members directly.

**Production failure:** A lambda capturing `this` and stored in a static map keeps the whole bean alive across a redeploy.

**Interviewer follows up:** "Why must captured locals be effectively final?" *Because they are copied. A local lives in a stack frame that is gone when the lambda runs later or on another thread, so sharing the variable would need a hidden heap cell and would add data races. A mutable local would give two diverging copies. Use an `AtomicInteger` or a one-element array if you need a changing counter, or better, a stream operation.*

</details>

**What-if:** Change `class Line` to `static class Line` and pass the `Order`. Predict the memory behaviour. *The reference is now explicit and visible in the constructor, so it is a choice and not a hidden cost.*

**Trap:** "Lambdas are syntactic sugar for anonymous classes." The syntax is shorter, but `this`, the compiled form and the capture rules differ.

**When not to:** Do not use an anonymous class where a lambda or a named class would be clearer. Do not make an inner class when a static nested one is enough.

**Pushback:** *Interviewer: "Inner classes are old style, use lambdas for everything."* Reply: "A lambda needs a functional interface with one method. An inner or anonymous class is still needed for several methods or state."

**If you come from:** C# has nested types and lambdas, and a C# lambda also captures by reference. JavaScript closures capture variables, not copies, which is the opposite of Java.

**Version line:** Lambdas: Java 8. Nestmates: Java 11. Omitted unused outer reference: JDK 18.

**Revise the basics:** [Inner classes and enums](03-dsa-and-interview/oops/inner-classes-enums.md).

```quiz
Q: What does a non-static inner class hold that a static nested class does not?
- A copy of the outer class's fields
+ A reference to the enclosing outer instance
- A lock on the outer object
- A separate class loader
? This hidden reference can keep the outer object alive.

Q: Inside a lambda body, what does this refer to?
- The lambda object
+ The instance of the enclosing class
- The functional interface
- Nothing, this is not allowed in a lambda
? Unlike an anonymous class, a lambda does not introduce a new this.

Q: Why must a local variable captured by a lambda be effectively final?
- The compiler is being strict for style
+ The lambda gets a copy of the value, so a changing variable would give two diverging values
- Locals are stored in the constant pool
- Because lambdas run in a separate thread
? The copy rule is the reason. Use an atomic or a stream reduction for counters.
```

---

## C25. Why enums? Why not constants?

**Spine:** An enum is a closed set of named instances that the compiler checks, so a wrong value cannot be passed and a switch can be checked for completeness.

**Analogy:** A fixed menu of order states on a screen against a free-text box. **Breaks at:** a menu cannot grow while the app runs. If the set changes often, an enum is the wrong tool, and a table is better.

### Level 1: Why not `static final int` constants?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `int` constants accept any int, so `setStatus(99)` compiles. An enum is a type with a fixed list of instances: `setStatus(Status.PAID)`. The compiler rejects anything else, the IDE lists the values, and printing gives a name instead of a number.

**Example:**

```java
static final int PAID = 1, SHIPPED = 2;
void setStatus(int s) { }              // setStatus(99) compiles

enum Status { NEW, PAID, SHIPPED }
void setStatus(Status s) { }           // only these three
```

**Interviewer follows up:** "What more can an enum do than a list of names?"

</details>

### Level 2: What can they carry?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** An enum is a class that implicitly extends `java.lang.Enum`, so it cannot extend another class, but it can implement interfaces. It is implicitly final, except that an enum with a constant that has a body is implicitly sealed (each such constant is an anonymous subclass). `values()` returns a fresh array copy on every call, and `valueOf` throws `IllegalArgumentException` for an unknown name. Each constant can have fields, a constructor and its own method body (a strategy per constant). `EnumMap` and `EnumSet` use the ordinal and are much faster and smaller than a `HashMap` or `HashSet` for enum keys.

**Example:**

```java
enum Fee {
    UPI(0), CARD(2) { @Override long of(long amount) { return amount * 2 / 100; } };
    private final int percent;
    Fee(int p) { percent = p; }
    long of(long amount) { return amount * percent / 100; }
}
```

**Interviewer follows up:** "Is an enum a safe singleton? And what about databases?"

</details>

### Level 3: What does the JVM guarantee, and what goes wrong with JPA?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The JVM creates each enum constant once, at class initialisation. Reflection cannot construct an enum (`Constructor.newInstance` throws `IllegalArgumentException: Cannot reflectively create enum objects`), and serialisation restores the existing constant by name. So a one-constant enum is the safest singleton, as Effective Java recommends.

**JPA:** `@Enumerated(EnumType.ORDINAL)` is the default and stores the position. Inserting a constant in the middle or reordering shifts every stored value, and old rows now mean other states. Use `@Enumerated(EnumType.STRING)`, and avoid renaming constants without a migration. Run on JDK 25.0.3: `Lvl.HIGH.ordinal()` is `1`, and that is what ORDINAL would store.

**Production failure:** A new constant `PENDING` is added in the middle of a status enum. The database still holds `1` for what used to be `PAID`, and now reads as `PENDING`. Reports are wrong and nothing throws.

**Interviewer follows up:** "Enum or sealed interface?" *An enum is a fixed set of singletons that share one shape. A sealed interface (Java 17) is a fixed set of types, each with its own fields: `Success(txId)` and `Failed(reason)`. Pattern `switch` over both is checked for completeness without `default`, for sealed types from Java 21.*

</details>

**What-if:** Append `REFUNDED` at the end instead of the middle. Predict the effect on `ORDINAL` data. *Old rows keep their meaning. Appending is safe, but `STRING` is still safer.*

**Trap:** "Enums are just constants." They are classes with instances, fields and behaviour.

**When not to:** Values read from a database table or a config that operations change without a release. Use a lookup table.

**Pushback:** *Interviewer: "Enums with logic in them are hard to test."* Reply: "A constant's method is an ordinary method and can be called directly. The strategy-per-constant keeps the rule next to the name, so a missing case shows up in review."

**If you come from:** C# enums are named integers, with no fields or methods (so Java's are much richer). Python `Enum` is closer. TypeScript union types such as `"NEW" | "PAID"` are the nearest match.

**Version line:** Enums: Java 5. Switch expressions over enums with exhaustiveness: Java 14. Sealed: Java 17.

**Revise the basics:** [Inner classes and enums](03-dsa-and-interview/oops/inner-classes-enums.md).

```quiz
Q: Why does @Enumerated(EnumType.ORDINAL) on a JPA entity cause bugs over time?
- It is slower than STRING
+ Inserting or reordering constants changes the stored numbers and silently changes what old rows mean
- It cannot store more than ten values
- It requires the enum to be public
? Use EnumType.STRING, and treat renaming a constant like a data migration.

Q: Why is a single-constant enum a safe singleton?
- It is lazily created on every call
+ The JVM creates the constant once, and reflection and serialisation cannot make a second one
- Enums are always synchronised
- Enums cannot be loaded twice by different class loaders
? A second class loader would still have its own copy, but reflection and serialisation cannot break it.

Q: Which fits better: Success(txId) and Failed(reason), each with different data?
- An enum with a nullable field for each
+ A sealed interface with a record per case
- Two static final ints
- A Map<String, Object>
? An enum constant shares one shape. Different shapes per case point to a sealed type.
```

---

## C32. Why `Optional` as a return type, and not everywhere?

**Spine:** `Optional` makes "there may be no result" part of a method's return type, so the caller cannot forget the empty case. It was designed for return values, not for fields or parameters.

**Analogy:** A parcel locker slip that says "parcel" or "no parcel", against a slip that may be blank. **Breaks at:** a slip costs nothing. `Optional` is an extra object, and it is not `Serializable`.

### Level 1: Why not return `null`?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A `null` return looks the same as a real value in the signature, so callers forget to check it and get a `NullPointerException` far from the cause. `Optional<User> findByEmail(String e)` tells the caller in the type that the user may be missing.

**Example:**

```java
Optional<User> u = repo.findByEmail(email);        // Spring Data supports Optional returns
String name = u.map(User::name).orElse("guest");
```

**Interviewer follows up:** "`orElse` or `orElseGet`?"

</details>

### Level 2: Which methods are traps?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `orElse(x)` always evaluates `x`, even when a value is present. `orElseGet(supplier)` calls the supplier only when empty. Run on JDK 25.0.3: `Optional.of("v").orElse(expensive())` ran `expensive()`, and `orElseGet(S::expensive)` did not. `Optional.of(null)` throws `NullPointerException`; use `ofNullable`. `get()` on an empty `Optional` throws `NoSuchElementException`, so prefer `orElseThrow()` (Java 10), which says what it does.

**Example:** `findById(id).orElse(createDefault())` inserts a default row on every call if `createDefault()` saves to the database. Use `orElseGet`.

**Interviewer follows up:** "Why not use `Optional` for fields and parameters?"

</details>

### Level 3: Why only return types?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The JDK designers (Brian Goetz and the `Optional` Javadoc) describe it as a return type for "no result". As a field, it adds an object per instance, is not `Serializable`, and JPA does not map it. As a parameter, it forces callers to wrap values and still allows `null` for the `Optional` itself. For collections, return an empty collection, never `Optional<List<X>>`. For hot paths, `OptionalInt` and friends avoid boxing.

**Production failure:** A method declared `Optional<Order>` returns `null` in one branch. Callers that trust the type call `.isPresent()` and get a `NullPointerException`. Never return `null` from an `Optional` method.

**Interviewer follows up:** "Is `Optional` a value-based class?" *Yes. Do not use `==` or `synchronized` on it. Valhalla value classes may later remove the allocation.*

</details>

**What-if:** Replace `orElseGet(this::loadDefault)` with `orElse(loadDefault())`. Predict the cost when the value is present. *`loadDefault()` runs every time anyway.*

**Trap:** "`Optional` removes `NullPointerException`." It documents absence for return values. A `null` `Optional` still throws.

**When not to:** Fields, parameters, collections and JPA entity attributes.

**Pushback:** *Interviewer: "`if (x != null)` is shorter."* Reply: "Inside one method, yes. Across an API, the type is the documentation the compiler keeps."

**If you come from:** Kotlin nullable types (`User?`) are checked by the compiler. C# has nullable reference types. Scala and Rust have `Option`, which Java's `Optional` resembles for return values only.

**Version line:** `Optional`: Java 8. `orElseThrow()` without arguments: Java 10. `isEmpty()`: Java 11.

**Revise the basics:** [WHY answers, item 18](03-dsa-and-interview/oops/why-answers.md).

```quiz
Q: What is printed?
> static String expensive() { System.out.println("ran"); return "x"; }
> Optional.of("v").orElse(expensive());
+ ran
- Nothing
- v
- x
? orElse evaluates its argument before the call. orElseGet takes a supplier and runs it only when empty.

Q: What does Optional.of(null) do?
- Returns Optional.empty()
+ Throws NullPointerException
- Returns an Optional holding null
- Compile error
? Use Optional.ofNullable for values that may be null.

Q: Which is the intended use of Optional?
+ The return type of a lookup that may find nothing
- A JPA entity field
- A method parameter for optional arguments
- Wrapping a List that may be empty
? Return an empty list for collections, and use overloads or a builder for optional parameters.
```

---

## C33. Why streams, and why carefully?

**Spine:** A stream describes what to compute over a collection, and the work runs only when a terminal operation asks for a result. That laziness gives clear code and short-circuiting, and it surprises anyone who expects a loop.

**Analogy:** A recipe written on a card, against cooking. Nothing happens until someone cooks it. **Breaks at:** a recipe can be reused. A stream can be consumed only once.

### Level 1: Why streams instead of loops?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A pipeline says the intent: filter paid orders, map to amounts, sum. No index variables or temporary lists. The library can short-circuit (`findFirst`, `anyMatch`) and can run in parallel without changing the code.

**Example:**

```java
long total = orders.stream()
    .filter(o -> o.status() == Status.PAID)
    .mapToLong(Order::amountPaise)
    .sum();
```

**Interviewer follows up:** "When does the `filter` actually run?"

</details>

### Level 2: What does laziness mean in practice?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Intermediate operations (`filter`, `map`, `peek`) only build the pipeline. A terminal operation (`sum`, `collect`, `findFirst`) pulls elements through it one at a time. So `Stream.of(1, 2, 3).map(...).filter(x -> x > 1).findFirst()` maps only 1 and 2 (run on JDK 25.0.3: "map 1", "map 2", then the result 2). A stream can be consumed once: a second terminal call throws `IllegalStateException`.

**Example (run on JDK 25.0.3):** `Stream.of("a", "b").peek(System.out::println).count()` printed `2` and never ran `peek`. Since Java 9, `count()` can compute the size directly from a sized source and skip the pipeline. Never put required side effects in `peek` or `map`.

**Interviewer follows up:** "Are parallel streams a free speed-up?"

</details>

### Level 3: What does it cost, and when are parallel streams wrong?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Each stage is a lambda call and boxing can creep in (`Stream<Integer>` instead of `IntStream`), so a tight loop over primitives is often faster as a `for` loop. Parallel streams run on the shared `ForkJoinPool.commonPool()`, which has about one thread per CPU core. A blocking call inside (HTTP, JDBC) starves every other parallel stream in the JVM. They help only for large CPU-bound work on data that splits well (arrays, `ArrayList`), and never with shared mutable state.

**Traps:** `Collectors.toMap` throws `IllegalStateException` on a duplicate key unless you pass a merge function. `sorted` is a stateful operation that buffers every element before passing any on. On a parallel stream, `forEach` does not keep the encounter order and `forEachOrdered` does.

**Production failure (illustrative):** A request handler uses `ids.parallelStream().map(client::fetch)` to call a slow service. Under load, all common-pool threads are blocked, and unrelated parallel work in the same JVM stalls. Use an executor sized for I/O, or virtual threads (Java 21).

**Interviewer follows up:** "`collect(Collectors.toList())` or `toList()`?" *`Stream.toList()` (Java 16) returns an unmodifiable list (run on JDK 25.0.3: `add` threw `UnsupportedOperationException`). `Collectors.toList()` gives no such guarantee, and in practice returns an `ArrayList`.*

</details>

**What-if:** Call `count()` twice on the same stream variable. Predict the second call. *`IllegalStateException: stream has already been operated upon or closed`.*

**Trap:** "Streams are always faster." They are often slower for small or primitive work. Choose them for clarity.

**When not to:** Code with checked exceptions in each step, complex control flow with `break` and `continue`, and blocking I/O in parallel.

**Pushback:** *Interviewer: "Streams are unreadable for juniors."* Reply: "Long chains are. Two or three named steps read better than a loop with flags. Past that, extract methods."

**If you come from:** C# LINQ is also lazy and similar. JavaScript array methods (`map`, `filter`) are eager and build a new array at each step. Python generators are lazy like Java streams.

**Version line:** Streams: Java 8. `takeWhile`, `dropWhile`: Java 9. `Stream.toList()`: Java 16. Gatherers ([JEP 485](https://openjdk.org/jeps/485)): final in Java 24.

**Revise the basics:** [WHY answers, item 19](03-dsa-and-interview/oops/why-answers.md).

```quiz
Q: How many times does map run?
> Stream.of(1, 2, 3).map(x -> { System.out.println(x); return x; })
>       .filter(x -> x > 1).findFirst();
- 3
+ 2
- 1
- 0
? Elements are pulled one at a time. findFirst stops after 2 passes the filter.

Q: What happens on the second count() call?
> Stream<Integer> s = Stream.of(1, 2);
> s.count();
> s.count();
- It returns 2 again
- It returns 0
+ IllegalStateException
- Compile error
? A stream can be consumed only once.

Q: Why is a blocking HTTP call inside parallelStream() a production risk?
- Parallel streams cannot make network calls
+ It blocks threads of the shared ForkJoinPool common pool, which other parallel work in the JVM also uses
- It always deadlocks
- It runs the calls in sequence anyway
? The common pool has about one thread per core. Use a dedicated executor or virtual threads for I/O.
```