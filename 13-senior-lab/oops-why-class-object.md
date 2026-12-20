# Why: class, object, constructor, static

Part of [OOPs, three levels of why](13-senior-lab/oops-why.md). Code on this page was compiled and run on JDK 25.0.3. Where behaviour depends on the Java version, the version is named.

---

## C01. Why a class when a `Map`, array or struct already exists?

**Spine:** A class gives the compiler a name and rules for a group of values, so a wrong value fails at the line that created it, not later in another service.

**Analogy:** A paper form with labelled boxes and a clerk who rejects bad entries, against a blank sheet. **Breaks at:** a form only lists fields. A class also carries behaviour, such as `add` and `compareTo`.

### Level 1: Why not just use a `Map<String, Object>`?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A `Map` accepts any key and any value, so a typo or a wrong type is found only when some other code reads it. A class fixes the field names and types, and its constructor refuses bad values. The mistake then fails at the line that caused it.

**Example (UPI payment amount):**

```java
Map<String, Object> m = new HashMap<>();
m.put("amount", "abc");              // accepted, fails later in the payment service

record Money(long paise) {
    Money { if (paise < 0) throw new IllegalArgumentException("negative: " + paise); }
}
new Money(-5);                       // fails here: IllegalArgumentException: negative: -5
```

**Interviewer follows up:** "But a DTO has no behaviour. Why not a `Map` there?"

</details>

### Level 2: Why does the compile-time type matter beyond catching typos?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Tools and libraries use the type. The compiler checks every use, the IDE renames a field across all callers, overload resolution picks methods by type, and Jackson and Bean Validation bind to declared fields. With a `Map`, each reader must know the keys and cast the values.

**Example:** Jackson reads the JSON `{"seats": 2}` into a `Map<String,Object>` as an `Integer`. It reads `3000000000` as a `Long` and `2.0` as a `Double`. Code that casts to `(Integer)` works in testing and breaks when a value grows. Into `record BookingRequest(int seats)` the value is exact, or Jackson gives a clear error naming the field.

**Interviewer follows up:** "An object costs memory. Why not a C-style struct with public fields?"

</details>

### Level 3: Why not a struct with public fields, and what does a class cost?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Public fields make every caller depend on the layout, so you cannot add validation or change the representation without breaking them. A class hides layout behind methods. The cost is real. Each object has a header (12 bytes on 64-bit HotSpot with compressed class pointers, 8 bytes with compact object headers) plus a reference to it. Millions of small objects mean pointer chasing and GC work.

**Example (illustrative, not from a named system):** A batch that sums 50 million order lines builds a `Money` object per line and spends its time in GC. A fix is a `long[]` of paise inside the hot loop and `Money` only at the edges. Value classes (Project Valhalla, JEP 401) are proposed to remove the identity cost. They are not in Java 25.

**Interviewer follows up:** "Record, class or Lombok `@Value`: which and why?"

**Answer:** Use a record for an immutable data carrier (Java 16): the compiler writes the constructor, accessors, `equals`, `hashCode` and `toString`. Use a class when you need mutable state, inheritance, a hidden representation or a no-argument constructor (JPA entities). Lombok `@Value` gives the same result as a record on older Java versions but needs an annotation processor. A record is only shallowly immutable: for `record Order(List<String> items)`, a caller who keeps the list can still change it after construction. Copy in the compact constructor: `items = List.copyOf(items);`. That is the Level 2 of the encapsulation chain, see [C05](13-senior-lab/oops-why-pillars.md).

</details>

**What-if:** Delete the compact constructor from `Money`. Predict what `new Money(-5)` does. *It is accepted. A record does not validate on its own.*

**Trap:** "Because Java is object-oriented." That restates the question. Name the failure the class prevents.

**When not to:** A truly dynamic shape, such as a config bag, a feature-flag payload or a passthrough JSON body. A `Map` or a `JsonNode` is right there.

**Pushback:** *Interviewer: "Maps are more flexible and ship faster."* Reply: "The flexibility moves the error from the compiler to production, and every reader has to know the keys."

**If you come from:** C# `struct` against `class` is value against reference, and Java has no user-defined value type yet. Python `dict` against `dataclass`, and TypeScript `Record<string, any>` against an `interface`, make the same trade.

**Version line:** Records are final in Java 16 ([JEP 395](https://openjdk.org/jeps/395)). Compact object headers are a product feature in Java 25 and off by default ([JEP 519](https://openjdk.org/jeps/519)). Value classes are still a proposal ([JEP 401](https://openjdk.org/jeps/401)).

**Revise the basics:** [Class, object, constructor](03-dsa-and-interview/oops/class-object-constructor.md).

```quiz
Q: What happens here?
> record Money(long paise) { }
> var m = new Money(-5);
- IllegalArgumentException, because a record validates its fields
- Compile error, because a record cannot hold a negative number
+ The object is created. A record validates nothing unless you write a compact constructor.
- NullPointerException
? A record only generates the constructor, accessors, equals, hashCode and toString. Validation is your code.

Q: Which case is the right place for a Map of String to Object instead of a class?
- The payload of a UPI payment request your service owns
- A Booking entity
+ A gateway that forwards JSON it does not interpret
- A constant such as MAX_SEATS
? Use a Map or JsonNode when the schema is truly dynamic or not yours. Your own request and entity types should be classes.

Q: Which is the strongest Level 3 reason against public fields?
- They use more memory than getters
+ Every caller depends on the layout, so you cannot add validation or change the representation without breaking callers
- Public fields are slower than methods
- Java forbids public fields in classes with constructors
? Public fields freeze the layout. Access cost is not the issue, because the JIT inlines trivial accessors.
```

---

## C02. Why is an object separate from its class? Identity, equality, pass by value

**Spine:** The class is the blueprint. Each object has its own state and identity. `equals` is a rule you choose for "same". Java copies the reference when it passes an argument.

**Analogy:** A bank's account-opening form against the signed accounts. Two accounts with ₹500 are still two accounts. **Breaks at:** a bank cannot change what "same account" means, but in Java you can override `equals`.

### Level 1: Why separate the class from the object?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The class describes the fields and methods once. Each object is one instance with its own field values, so 10,000 accounts need one `Account` class and 10,000 objects. The code is stored once and the state is stored per object.

**Example:**

```java
Account a = new Account("A1", 500);
Account b = new Account("A1", 500);
System.out.println(a == b);        // false: two objects, two identities
System.out.println(a.equals(b));   // false unless Account overrides equals
```

**Interviewer follows up:** "`==` says false. What does `equals` compare, and why do I need both?"

</details>

### Level 2: Why keep identity, equality and state as three separate ideas?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Identity means which object it is, and `==` compares references. State is the field values. Equality is a rule you define for "the same thing". A payment transaction is its id: two transactions with equal amounts are different transactions. `Money(500)` is its value: any two are interchangeable. The default `equals` is `==`, so a value type must override it.

**Example:** `record Money(long paise)` gets value-based `equals` and `hashCode` for free, so `new Money(500).equals(new Money(500))` is `true`. A hand-written `Transaction` class compares by `id` only. If you override `equals` you must override `hashCode` too. Why, and what breaks in a `HashSet` otherwise, is in [C13](13-senior-lab/oops-why-contracts.md).

**Interviewer follows up:** "Java passes objects by reference, right?"

</details>

### Level 3: Why do we say Java is always pass-by-value?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A call copies each argument into the callee's local variable slot. For an object variable, the value that is copied is the reference. The callee has its own copy of the pointer to the same heap object. Changing the object through it is visible to the caller. Reassigning the copy is not. So Java cannot write a `swap`, and a method that needs to return two things returns a record.

**Example:**

```java
static void addTo(List<String> l)     { l.add("x"); }                    // caller sees it
static void reassign(List<String> l)  { l = new ArrayList<>(); l.add("y"); } // caller does not
static void swap(Integer a, Integer b) { Integer t = a; a = b; b = t; }    // caller sees no swap
```

After `addTo(list); reassign(list);` the caller's list is `[x]`. **Production failure:** a helper that clears and refills a list passed in, while the caller is iterating it, throws `ConcurrentModificationException`.

**Interviewer follows up:** "So should a method change its arguments?" *Reply: avoid it. Return a new value, or document the mutation in the method name.*

</details>

**What-if:** In `addTo`, replace `l.add("x")` with `l = List.of("x")`. Predict the caller's list. *Unchanged. You reassigned the copy.*

**Trap:** "Primitives are by value and objects are by reference." Both are by value. What is copied differs.

**When not to:** Do not override `equals` for an entity whose id is assigned by the database and is `null` before save, unless you handle that case. See C13 in [Contracts](13-senior-lab/oops-why-contracts.md).

**Pushback:** *Interviewer: "C++ has references, so Java must too."* Reply: "A C++ reference aliases the caller's variable, so reassigning it changes the caller. A Java reference variable is copied, so it cannot."

**If you come from:** C# `ref` and `out` pass the variable itself. Java has no equivalent. Python and JavaScript behave like Java ("pass by object reference").

**Version line:** No version dependence. Each parameter is a new variable initialised with the argument value: [JLS 8.4.1](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.1) and [JLS 15.12.4.2](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12.4.2). For the `Integer` cache surprise with `==`, see [Java bridge](13-senior-lab/java-bridge.md).

**Revise the basics:** [Object and memory](03-dsa-and-interview/oops/object-memory.md).

```quiz
Q: What does the caller's list contain afterwards?
> static void f(List<String> l) { l = new ArrayList<>(); l.add("y"); }
> List<String> list = new ArrayList<>(List.of("x"));
> f(list);
- [y]
- [x, y]
+ [x]
- []
? The method reassigns its own copy of the reference. The caller's variable still points to the original list.

Q: Which statement is correct?
- Java passes objects by reference and primitives by value
+ Java passes everything by value. For an object variable, the value is a reference.
- Java passes by reference when the parameter is final
- Java passes by value only inside lambdas
? One rule for everything: the argument value is copied. For objects the copied value is the reference.

Q: Money is a record. a and b are two separate objects with 500 paise each. Which single statement proves, by itself, that Money is compared by value?
- a == b is true
+ a.equals(b) is true although a != b
- a.hashCode() is not zero
- a.getClass() == b.getClass()
? Two separate objects are never ==. Equal hash codes alone do not prove equality, because different values can share a hash. The record's generated equals compares the fields.
```

---

## C03. Why constructors when setters exist?

**Spine:** A constructor makes the object valid from its first moment and allows `final` fields. A setter allows a half-built object that other code can see.

**Analogy:** A ticket counter that prints a seat ticket only once it has the seat and the passenger, against a blank ticket you fill in later. **Breaks at:** a constructor cannot update an existing ticket. For changes you still need methods.

### Level 1: Why constructors when setters can fill the fields?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A constructor forces the required values at creation and validates them, so no half-built object exists. With setters, the object exists in an invalid state between `new` and the last `set`, and any code that gets it in that window sees broken data.

**Example:**

```java
Account a = new Account();     // no id, balance 0
a.setBalance(-1);              // nothing stops this

Account b = new Account("A1", -1);   // throws IllegalArgumentException in the constructor
```

**Interviewer follows up:** "Why does that matter beyond tidiness?"

</details>

### Level 2: Why do constructors make immutability and thread safety possible?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A `final` field can be assigned only in a constructor. The Java Memory Model (JLS 17.5) guarantees that a thread that sees the object also sees its final fields as they were at the end of construction, even if the object was handed over without synchronisation. The condition is that `this` does not escape during construction. A field that a setter assigns cannot be `final`, so it gets no such guarantee. The mechanism is a freeze action at the end of the constructor, which HotSpot implements as a store-store barrier before the reference can be published (the full explanation is in [C11](13-senior-lab/oops-why-contracts.md)).

**Example:** A config object built with setters and put into a shared static field can be read by request threads while it is half set. The same object with `final` fields and a constructor cannot. The guarantee matters most on weak-memory CPUs such as ARM. On x86 the bug is rare and hard to reproduce, which is why it reaches production.

**Interviewer follows up:** "Where does this show up in Spring?"

</details>

### Level 3: Why is constructor injection preferred in Spring?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The dependencies become `final` fields and appear in the constructor signature. A unit test can call `new OrderService(fakeRepo)` without a container. A missing bean fails at startup with either style (a required `@Autowired` field fails too), so that is not the difference. The difference is that an object built with `new` cannot be left half-wired. Spring calls the constructor by reflection. With a single constructor, `@Autowired` is not needed (Spring 4.3 and later). Too many parameters is a signal that the class has too many jobs. A class with only a parameterised constructor can still be proxied: Spring (4.0 and later) creates the CGLIB subclass instance through Objenesis, which skips the constructor, so constructor injection and `@Transactional` work together.

**Example:**

```java
class OrderService {
    private final OrderRepository repo;
    OrderService(OrderRepository repo) { this.repo = repo; }
}
// Field injection: new OrderService() in a test leaves repo null, and the first call throws NullPointerException.
```

**Circular references:** Constructor injection cannot resolve a cycle and fails at startup. Since Spring Boot 2.6, cycles are also refused for field and setter injection unless you set `spring.main.allow-circular-references=true`.

**Interviewer follows up:** "Why does the default constructor disappear when I add one? Why must `super()` come first? What if the parent constructor calls a method the child overrides?"

**Answer, why the parent runs first:** The child's constructor may use inherited fields, so the parent part of the object must be valid before the child part starts. The compiler therefore inserts `super()` as the first step if you do not write it. The order is: parent constructor, then the child's field initialisers, then the rest of the child constructor.

**The trap (run on JDK 25.0.3):**

```java
class P { P() { System.out.println("P sees " + init()); } String init() { return "P"; } }
class C extends P {
    String f = "set";
    @Override String init() { return f; }
}
new C();   // prints "P sees null": the child's field initialiser has not run yet
```

The overridden method runs in the child but reads a child field that is still `null` (or `0`). The same happens with `this` passed to another thread or a listener from inside a constructor (`this` escape), which also voids the `final`-field guarantee above. A `final` field that is a compile-time constant, such as `final int n = 7`, is already inlined, so it reads 7 even then. Rule: a constructor must not call an overridable method. Make the method `private` or `final`, or move the work to a factory method.

</details>

**Version split, constructor rules:**

| Java version | What you can write before `super(...)` or `this(...)` |
|--------------|-------------------------------------------------------|
| 8 to 24 | Nothing, except expressions in the arguments, such as `super(check(n))` with a static method |
| 25 | Statements that do not use `this` (flexible constructor bodies, JEP 513) |

```java
static class Child extends Base {
    Child(int n) {
        if (n < 0) throw new IllegalArgumentException("n");  // legal in Java 25, a compile error before
        super(n);
    }
}
```

Compiled and run on JDK 25.0.3: `new Child(-1)` throws before `Base` runs. The compiler adds a no-argument constructor only when you declare none (JLS 8.8.9), so adding any constructor removes it.

**What-if:** Make `Account.balance` non-final and add `setBalance`. Predict what you lose. *The thread-safe publication guarantee, and the rule that the balance is valid from the start.*

**Trap:** "A constructor initialises the fields." True but weak. The strong points are validation and `final`.

**When not to:** A class with many optional parameters needs a builder. JPA entities and deserialisers need a no-argument constructor, which can be `protected`.

**Pushback:** *Interviewer: "JavaBeans need setters."* Reply: "JPA and Jackson need a no-argument constructor or a creator, not public setters. Jackson can use a constructor or a record directly."

**If you come from:** C# has `init`-only properties and `required` members. Python has `@dataclass(frozen=True)`. TypeScript has `readonly`.

**Version line:** Flexible constructor bodies: [JEP 513](https://openjdk.org/jeps/513), final in Java 25. Final-field semantics: [JLS 17.5](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.5). Boot 2.6 circular-reference change: [release notes](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.6-Release-Notes).

**Revise the basics:** [Class, object, constructor](03-dsa-and-interview/oops/class-object-constructor.md), [static, final, this, super](03-dsa-and-interview/oops/static-final-this-super.md).

```quiz
Q: What does this do on Java 21?
> class Child extends Base {
>   Child(int n) {
>     if (n < 0) throw new IllegalArgumentException();
>     super(n);
>   }
> }
+ Compile error. Before Java 25, super(...) must be the first statement.
- Compiles and works
- Compiles with a warning
- Throws at run time only
? JEP 513 (flexible constructor bodies) is final in Java 25. On earlier versions, put the check in a static method called inside the argument: super(check(n)).

Q: Why can a thread that sees an object always see its final fields correctly?
- Because final fields are stored in a separate memory area
- Because the constructor is synchronized
+ Because the Java Memory Model guarantees it for final fields after construction, provided this did not escape
- Because the JIT never reorders instructions in constructors
? JLS 17.5 gives final-field safety. It does not apply to non-final fields or to an object that leaks this from its constructor.

Q: A class has a no-argument constructor. You add Account(String id). What happens to the no-argument constructor?
- It stays
+ It is gone, because the compiler adds a default one only when you declare none
- It becomes private
- It becomes abstract
? JLS 8.8.9. Add your own no-argument constructor if a framework needs it.
```

---

## C04. Why `static`? Why is `main` static?

**Spine:** `static` means one copy per class, for things that need no object. Use it for constants and pure helpers, not for shared mutable state.

**Analogy:** The rule board at a cinema entrance, one for the whole building, against each person's ticket. **Breaks at:** a board is read by people. A static variable can be changed by any thread at any time, and you cannot swap it per test.

### Level 1: Why does `static` exist?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Some things do not depend on one object's state: constants, pure helper functions and factory methods. A `static` member belongs to the class, so there is one copy and you call it without creating an object.

**Example (seat booking):**

```java
static final int MAX_SEATS_PER_BOOKING = 6;
static boolean isValidUpiId(String s) { return s != null && s.matches("[\\w.-]+@[\\w]+"); }
static Seat of(String code) { return new Seat(code); }   // factory
```

**Interviewer follows up:** "If it is so handy, why not make everything static?"

</details>

### Level 2: Why does static hurt?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A static call hides the dependency, because the call site does not show that the class needs it. A mutable static field is global state shared by all threads and all requests. You cannot replace it per test without special tools such as `mockStatic`. A static reference also keeps its objects alive until the class is unloaded, which causes class-loader leaks when an application is redeployed.

**Example:** A `static SimpleDateFormat` shared by request threads gives wrong dates or exceptions under load, because it keeps an internal `Calendar`. The fix is `DateTimeFormatter`, which is immutable and thread-safe (Java 8). A `static int seatsLeft` has the same problem: concurrent bookings lose updates.

**Interviewer follows up:** "How do you build a lazy singleton with static and no `synchronized`?"

</details>

### Level 3: What does the JVM guarantee for static initialisation, and why is `main` static?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The JVM initialises a class once, under an initialisation lock (JLS 12.4.2). Other threads that need the class wait until the static initialiser finishes, then see its writes. The holder idiom uses this: the nested class is initialised on the first `get()` (loading may happen earlier, initialisation is what runs the static code, [JLS 12.4.1](https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.4.1)), so the singleton is lazy and thread-safe without `synchronized`. `main` is static because the launcher calls it before any object exists.

The other parts of the signature have reasons too. `public` because the launcher lives outside your package and must be able to call it. `void` because the process exit status is not a return value: it is set by `System.exit(n)`, or is non-zero if `main` ends with an uncaught exception. `String[]` because the command-line arguments arrive as strings.

**Example:**

```java
class Holder {
    private Holder() { System.out.println("Holder created"); }
    private static class Lazy { static final Holder I = new Holder(); }
    static Holder get() { return Lazy.I; }
}
// Holder.get(); Holder.get();  prints "Holder created" once.
```

**Production failure:** If a static initialiser throws (for example, a missing config file), the first use throws `ExceptionInInitializerError`. Every later use throws `NoClassDefFoundError`, which hides the cause. Read the first exception in the log.

**Initialisation triggers:** A class is initialised on its first instance creation, first static method call, or first use of a non-constant static field. Merely writing `Holder.class` does not initialise it, and neither does reading a `static final` compile-time constant.

**Order with inheritance:** parent static initialisers, child static initialisers, then for each `new`: parent instance initialisers and constructor, child instance initialisers and constructor.

**Is the holder idiom the best singleton?** Not always. Three things break a plain singleton: reflection can call the private constructor (`setAccessible(true)`), serialisation can create a second instance unless you add `readResolve`, and a second class loader gets its own copy. A single-element `enum` singleton is safe against the first two, which is why Effective Java recommends it. In Spring, you rarely write a singleton by hand: the container's singleton scope gives one per container and is testable.

**Interviewer follows up:** "Static `main` is the rule? What about Java 25?"

</details>

**Version split, entry point:**

| Java version | Entry point |
|--------------|-------------|
| 8 to 24 | `public static void main(String[] args)` is required. Java 21 to 24 had it as a preview feature only. |
| 25 | An instance `void main()` is allowed, and so is a source file with no class declaration (compact source file). The launcher tries a static `main` first, then an instance one, and `args` is optional. |

Run on JDK 25.0.3: a file `Hello.java` containing only `void main() { System.out.println("hello"); }` runs with `java Hello.java`. On Java 21 the same file does not compile without `--enable-preview`.

**What-if:** Replace the holder with `private static final Holder I = new Holder();` in the outer class. Predict when it is created. *When the outer class is initialised (for example, when any other static method of it is first called), even if nobody calls `get()`.*

**Trap:** "Static methods are faster." The JIT inlines small instance methods too. The reason to choose `static` is that there is no object state, not speed.

**When not to:** Anything with changing state, anything you want to replace in a test, and anything that talks to a database or the network. Make it an instance and inject it.

**Pushback:** *Interviewer: "A static utility class is simpler than a bean."* Reply: "For a pure function it is. Once it reads config or calls a service, it needs injection, or you cannot test it without tooling."

**If you come from:** C# static classes, Python module-level functions and JavaScript module exports play the same role. Java has no top-level functions before Java 25's compact source files, so it uses static methods.

**Version line:** Instance main and compact source files: [JEP 512](https://openjdk.org/jeps/512), final in Java 25. Class initialisation: [JLS 12.4.2](https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.4.2).

**Revise the basics:** [static, final, this, super](03-dsa-and-interview/oops/static-final-this-super.md).

```quiz
Q: Why is the holder idiom lazy and thread-safe without synchronized?
- The compiler inserts a lock around every static method
- Static fields are volatile
+ The JVM initialises a class once under an initialisation lock, and the nested class is initialised only on the first get()
- The holder is created at JVM start-up
? JLS 12.4.2 makes class initialisation thread-safe, and the nested class is not initialised until first use.

Q: A static initialiser throws on first use. What do later uses throw?
- The same exception each time
- Nothing, the class loads again
+ NoClassDefFoundError, which hides the original cause
- NullPointerException
? The first failure is ExceptionInInitializerError. After that the class is marked erroneous.

Q: What does this print?
> class P { P() { System.out.println(init()); } String init() { return "P"; } }
> class C extends P { String f = "set"; String init() { return f; } }
> new C();
- P
- set
+ null
- Compile error
? The parent constructor runs before the child's field initialisers, so the overridden init() reads f while it is still null.

Q: Why is a static SimpleDateFormat shared by request threads a bug?
+ It is not thread-safe, because it keeps mutable internal state, so concurrent calls can give wrong dates
- Static fields cannot hold objects with state
- SimpleDateFormat is deprecated for removal and throws
- It is only slow, not wrong
? Use DateTimeFormatter (Java 8), which is immutable and thread-safe.
```
