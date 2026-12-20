# Why: contracts, final, String, equals and hashCode, access

Part of [OOPs, three levels of why](13-senior-lab/oops-why.md). Code on this page was compiled and run on JDK 25.0.3 unless marked otherwise. Where behaviour depends on the Java version, the version is named.

---

## C10. Abstract class or interface, at three levels

**Spine:** An interface is a contract that any type can sign. An abstract class is a partial implementation with state, for a family of related types.

**Analogy:** A driving licence (anyone who passes the test can hold it) against a family business (shared premises, stock and rules, and you are born into it). **Breaks at:** a class can sign many contracts but belong to one family.

### Level 1: What is the difference?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** An interface says what a type can do. An abstract class says what a family of types is, and can hold fields, constructors and half-finished code. A class implements many interfaces but extends one class.

**Example:**

```java
interface Notifier { void send(String to, String msg); }          // capability

abstract class BaseNotifier implements Notifier {                 // family with shared state
    private final RateLimiter limiter;
    protected BaseNotifier(RateLimiter l) { this.limiter = l; }
    public final void send(String to, String msg) {               // template method
        limiter.acquire();
        doSend(to, msg);
    }
    protected abstract void doSend(String to, String msg);
}
```

**Interviewer follows up:** "Interfaces have default methods now. Why keep abstract classes?"

</details>

### Level 2: What can an abstract class do that an interface cannot?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** An abstract class can have instance fields, constructors and `protected` members. An interface cannot hold instance state: its fields are `public static final` constants, and it has no constructor. That is deliberate, it avoids multiple inheritance of state (see [C08](13-senior-lab/oops-why-pillars.md)). Interface methods can be `default` or `static` (Java 8) and `private` (Java 9), so they can share code but not data.

**Example:** `BaseNotifier` above keeps a `RateLimiter` field and runs the same steps for every subclass. An interface default method has no field to keep the limiter in, so it would need the implementer to supply it again.

**Interviewer follows up:** "So which one do you pick when you design a new type?"

</details>

### Level 3: How do you choose, and what does the choice cost later?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Start with an interface. It keeps the type open: any class can implement it, including a class that already extends something else. Add an abstract class only when subclasses share state or a fixed algorithm (template method). The abstract class is a one-time choice for each subclass, because Java allows one superclass. The usual pattern is both: the interface for callers, the abstract class as an optional skeleton, like `List` and `AbstractList` in the JDK.

**Evolution:** Adding a method to a published interface used to break every implementer. Since Java 8 you add it as a `default`. Adding an abstract method to an abstract class breaks its subclasses in the same way, so use a non-abstract method with a safe default.

**Spring link:** `HandlerInterceptor` has default methods for `preHandle`, `postHandle` and `afterCompletion`, so you implement only the one you need. `OncePerRequestFilter` is an abstract class because it holds the "run once per request" logic.

**Interviewer follows up:** "Marker interface or annotation?" *A marker interface (`Serializable`) creates a type you can use in a signature and check at compile time. An annotation carries data and is read at run time by reflection. Use an interface when you need the type, an annotation when you need metadata.*

**Why `Serializable` is a marker, and why it is risky:** `ObjectOutputStream` checks `instanceof Serializable` before writing an object, so the empty interface is an opt-in switch. Without a declared `serialVersionUID`, the compiler-derived one changes when the class changes, and old data fails with `InvalidClassException`. Deserialisation builds objects without running their constructors, so it skips validation, and deserialising untrusted bytes has led to remote code execution through gadget chains. Prefer JSON or another explicit format, and if you must accept Java serialisation, set a deserialisation filter (`ObjectInputFilter`, Java 9).

</details>

**What-if:** Replace `BaseNotifier` with an interface that has a `default send(...)` calling `doSend`. Predict what you lose. *The `RateLimiter` field and the constructor that makes it required, and the ability to declare `send` final. A default method can be overridden by every implementer.*

**Trap:** "Abstract class is for IS-A and interface is for CAN-DO." True as a start, but the Level 2 point, state, is the one that decides.

**When not to:** Do not create an abstract base for one subclass. Do not use an interface just to hold constants.

**Pushback:** *Interviewer: "With defaults and private methods, interfaces can do everything. Drop abstract classes."* Reply: "Not state. If the subclasses need a shared field with a required constructor or a `final` method, an abstract class is still the right tool."

**If you come from:** C# has the same split plus default interface methods since C# 8. Python has `abc.ABC`, where an abstract base class and a mixin look the same. Go has only interfaces and no inheritance.

**Version line:** Default and static interface methods: Java 8. Private interface methods: Java 9. Sealed interfaces: Java 17.

**Revise the basics:** [Abstract vs interface](03-dsa-and-interview/oops/abstract-vs-interface.md).

```quiz
Q: Which need makes an abstract class the better choice?
- Many unrelated classes should be usable through one type
+ Subclasses share a required constructor argument, a field and a fixed sequence of steps
- You want to add a method later without breaking implementers
- You want a class to extend two parents
? Instance state and constructors exist only in classes. The other options point to an interface.

Q: Why can an interface not have instance fields?
- Interfaces are loaded before classes
+ A class implements many interfaces, so instance fields would give multiple inheritance of state
- The JVM stores them in the constant pool
- It can, with the private keyword
? Interface fields are public static final constants. State is allowed from one class only.

Q: You add a new abstract method to a published interface. What happens to existing implementers?
- Nothing, they inherit an empty body
+ They fail to compile when rebuilt, and fail with AbstractMethodError if called without recompiling
- They are automatically made abstract
- Java 8 adds a default body
? To add a method safely, give it a default body.
```

---

## C11. Why `final`? (class, method, field, local)

**Spine:** `final` fixes something so that nobody, including future you, can change it by accident. For fields it also gives a thread-safety guarantee.

**Analogy:** A signed contract: the clauses cannot be edited after signing. **Breaks at:** a contract that lists a mutable thing, such as "the warehouse", does not stop the warehouse contents from changing. A `final List` is the same.

### Level 1: What does `final` do in each place?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A `final` variable is assigned once. A `final` method cannot be overridden. A `final` class cannot be extended. A `final` local or parameter documents that it will not be reassigned, and a lambda can capture it (effectively final is enough).

**Example:**

```java
final class Money { private final long paise; Money(long p) { paise = p; } }   // no subclass, no change
class Base { final void audit() { /* must run the same for every subclass */ } }
```

**Interviewer follows up:** "So a `final List` is immutable?"

</details>

### Level 2: Why is `final List` not immutable, and what does immutability buy?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `final` fixes the reference, not the object it points to. `final List<String> xs = new ArrayList<>()` still allows `xs.add("a")`. An object is immutable when none of its state can change after construction: all fields `final`, no mutators, and mutable parts copied in and out. An immutable object can be shared by any number of threads without locks and used safely as a map key.

**Example:**

```java
final class Order {
    private final List<String> items;
    Order(List<String> items) { this.items = List.copyOf(items); }   // copy in, immutable
    List<String> items() { return items; }                           // already immutable
}
```

A record is immutable only if its components are, which is the [C05](13-senior-lab/oops-why-pillars.md) point about `List` components.

**Interviewer follows up:** "Why does the Java Memory Model treat `final` fields specially?"

</details>

### Level 3: What is the guarantee, and where does `final` hurt?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** After a constructor finishes, every thread that sees the object also sees its `final` fields as they were at the end of construction, even without synchronisation ([JLS 17.5](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.5)). The guarantee does not cover non-final fields, and it is lost if `this` escapes during construction.

**Mechanism:** The memory model defines a *freeze action* on the final fields at the end of the constructor. A reader that gets the reference to the object sees the frozen values, and also sees anything reachable through those final fields as it was at that moment (for example the contents of a `final List` filled inside the constructor, but not changes made later). A JVM implements the freeze by ordering the field stores before the store that publishes the reference. HotSpot emits a release (store-store) barrier at the end of a constructor that writes final fields. On x86 that costs almost nothing because the hardware already keeps stores in order. On ARM it is a real instruction, and without it a reader could see the default value (`0` or `null`) of a field that was assigned in the constructor. This is why the bug shows up only on some hardware. The costs: a `final` class cannot be mocked by old Mockito versions (Mockito 5 uses the inline mock maker by default and can), and it cannot be proxied by a CGLIB subclass.

**Spring link:** A `final` `@Service` class fails at start-up when Spring needs a CGLIB class proxy. A `final` method in a normal class is skipped silently, so `@Transactional` on it does nothing. Kotlin classes are `final` by default, so the `kotlin-spring` (all-open) compiler plugin opens classes annotated with Spring annotations.

**Production failure:** Reflection can change a `final` instance field with `setAccessible(true)`, but the JIT may not see the change (HotSpot trusts `static final` fields as constants), so readers can see mixed results. Never rely on it. A `static final` field cannot be set through reflection, and records and hidden classes reject `setAccessible` writes to their final fields.

**Interviewer follows up:** "Is `final` on a method parameter worth writing?" *It adds noise and no run-time effect. Many teams enable it with a linter. Prefer small methods instead.*

</details>

**What-if:** Remove `final` from `Order.items` and drop the copy. Predict what a caller holding the original list can do. *Change the order's items after construction, with no rule running.*

**Trap:** "`final` means constant." It means assigned once. A constant variable (JLS 4.12.4) is a `final` variable of a primitive or `String` type initialised with a constant expression. `static` is not required, so a local `final int n = 7;` is one too.

**When not to:** Do not make a class `final` that a framework must subclass or proxy, and do not make JPA entities `final` (Hibernate needs a subclass for lazy loading).

**Pushback:** *Interviewer: "Final everywhere is noise."* Reply: "For fields of value objects it is the only way to get the memory-model guarantee. For locals I agree it is noise."

**If you come from:** C# `readonly` fields and `sealed` classes, JavaScript `const` (reference only, same as `final`), Kotlin `val` and classes closed by default.

**Version line:** Final-field semantics: JLS 17.5. Records (Java 16) have final fields. The old trick of clearing the `final` modifier through reflection stopped working in Java 12.

**Revise the basics:** [static, final, this, super](03-dsa-and-interview/oops/static-final-this-super.md), [equals, hashCode, immutable](03-dsa-and-interview/oops/equals-hashcode-immutable.md).

```quiz
Q: What can you do with this declaration?
> final List<String> xs = new ArrayList<>();
- xs = new ArrayList<>();
+ xs.add("a");
- Nothing, the list is immutable
- xs = null;
? final fixes the reference only. The list can still be changed.

Q: A Spring @Service class is declared final and Spring needs a CGLIB proxy for it. What happens?
- The proxy is created and works
+ Start-up fails, because a final class cannot be subclassed
- The annotation is ignored silently
- Spring switches to a JDK proxy, which needs an interface and fails without one at run time
? A final class fails at start-up. A final method inside a non-final class is the silent case.

Q: What does the Java Memory Model guarantee for final fields?
- They are stored in registers
+ A thread that sees the object after construction sees the final fields' values, without synchronisation, if this did not escape
- Every field of the object is visible, not only final ones
- The object is created atomically
? Only final fields get this guarantee (JLS 17.5).
```

---

## C12. Why is `String` immutable?

**Spine:** An immutable string can be shared freely, cached and used as a key, so the JVM, the class loader and the security checks can trust it.

**Analogy:** A printed railway ticket with your name. Anyone can look at it, and nobody can change the seat after the check. **Breaks at:** a printed ticket can be thrown away. A `String` stays in memory until nothing refers to it, so a password in a `String` stays there longer than in a `char[]` you can zero.

### Level 1: What does immutability give?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Strings are used everywhere: map keys, file names, class names, URLs. If one could change after you checked it, a check would not be valid at the point of use. Immutability also lets the JVM keep one copy of each literal (the string pool) and share it.

**Example (run on JDK 25.0.3):**

```java
String a = "ab", b = "a" + "b";                // compile-time constant: same pooled object
String x = "a", c = x + "b";                   // computed at run time: new object
System.out.println(a == b);                    // true
System.out.println(a == c);                    // false
System.out.println(a == c.intern());           // true
System.out.println(a == new String("ab"));     // false
```

**Interviewer follows up:** "What else does immutability buy besides sharing?"

</details>

### Level 2: What does it buy for HashMap, threads and security?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The hash code of a `String` is computed once and cached in the object, so map lookups are fast. The cache is a plain, non-final `int hash` field, and it is thread-safe through a benign data race: two threads may both compute the hash, they get the same value, and an `int` write is atomic, so a thread sees either 0 (and recomputes) or the correct value. The key never changes, so it never ends up in the wrong bucket. Many threads can read the same string without a lock. For security, a file path or a database URL that passed a check cannot be modified by another thread before it is used.

**Example:** A `StringBuilder` is mutable and does not override `equals` or `hashCode`, so it compares by identity. Using one as a `HashMap` key finds nothing by content. A `List<Integer>` used as a key and then changed is the real mutable-key bug (see [C13](13-senior-lab/oops-why-contracts.md)): the entry is stored in the old bucket and the lookup with the new hash misses.

**Interviewer follows up:** "What does it cost?"

</details>

### Level 3: What does it cost, and how does the JVM reduce it?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Every change creates a new object, so `s += x` in a loop copies the string each time and is quadratic in the number of appends. Use `StringBuilder` in loops. A single `+` expression outside a loop is fine: since Java 9 the compiler emits `invokedynamic` (JEP 280) and the JVM picks an efficient strategy. Since Java 9 a `String` stores `Latin-1` text as one byte per character (compact strings, JEP 254). The pool lives in the heap since Java 7, so unreferenced literals can be collected.

**Example:** `new String("ab")` creates one new heap object. The literal `"ab"` goes into the pool if it is not already there, so the count is one or two objects depending on whether the literal was already present. `intern()` returns the pooled instance. Calling it on huge variable data is a memory risk.

**Why the class is `final` too:** Immutability is a promise about every instance, so the class must stop subclassing. If `String` could be extended, a subclass could add a mutable field or override `equals`, `hashCode` or `length`. A method that accepts a `String` could no longer trust that the value it checked is the value it uses, and a `HashMap` key could change its hash. The `value` array is `private final` and never handed out, and since Java 17 strong encapsulation stops `setAccessible` on `java.lang.String.value` ([C14](13-senior-lab/oops-why-contracts.md)).

**Checklist for your own immutable class:** declare the class `final` (or give it only private constructors and static factories), make every field `private final`, write no setters, copy mutable inputs in the constructor (`List.copyOf`) and never return a mutable internal object, and do not let `this` escape from the constructor. A record does most of this for you, except the defensive copies.

**Example (run on JDK 25.0.3): an immutable train ticket**

```java
final class Ticket {                                  // 1. final: no mutable subclass
    private final String pnr;                         // 2. private final fields
    private final List<String> passengers;
    Ticket(String pnr, List<String> passengers) {
        this.pnr = Objects.requireNonNull(pnr);
        this.passengers = List.copyOf(passengers);    // 3. copy in
    }
    String pnr() { return pnr; }
    List<String> passengers() { return passengers; }  // 4. already unmodifiable, safe to return
    Ticket withPassenger(String name) {               // 5. a "change" returns a new object
        List<String> next = new ArrayList<>(passengers);
        next.add(name);
        return new Ticket(pnr, next);
    }
}

List<String> names = new ArrayList<>(List.of("Asha"));
Ticket t = new Ticket("PNR123", names);
names.add("Intruder");          // t.passengers() is still [Asha]
t.passengers().add("x");        // UnsupportedOperationException
Ticket t2 = t.withPassenger("Ravi");
// t.passengers() = [Asha], t2.passengers() = [Asha, Ravi]
```

Remove `List.copyOf` and the first test fails: the ticket shows `[Asha, Intruder]`, because it shares the caller's list. Remove `final` from the class and a subclass could add a setter, so code that receives a `Ticket` could no longer trust it.

**Production failure:** Logging a password or token in a `String` keeps it in memory and often in log files. Mask it at the logging layer. `char[]` helps only for the memory part.

**Interviewer follows up:** "`String`, `StringBuilder`, `StringBuffer`?" *`StringBuilder` is mutable and not synchronised. `StringBuffer` is the synchronised legacy version. Use `StringBuilder`.*

</details>

**What-if:** Put a `StringBuilder` in a `HashSet`, then append to it. Predict `contains`. *It is still found by identity if you pass the same instance, but a separate builder with the same text is never found, because there is no content equality.*

**Trap:** "`==` compares strings." It compares references. Use `equals`, and `"literal".equals(x)` to avoid a null pointer.

**When not to:** Do not call `intern()` for general deduplication, and do not use `String` for secrets you must wipe.

**Pushback:** *Interviewer: "Immutable strings waste memory."* Reply: "The pool and compact strings reduce it, and the JIT removes many temporary objects. Where it matters, as in loops, `StringBuilder` is the tool."

**If you come from:** C# strings are also immutable and interned. Python strings are immutable. JavaScript strings are immutable. C++ `std::string` is mutable.

**Version line:** Pool in heap: Java 7. Compact strings ([JEP 254](https://openjdk.org/jeps/254)) and indy concatenation ([JEP 280](https://openjdk.org/jeps/280)): Java 9.

**Revise the basics:** [String interview](03-dsa-and-interview/oops/string-interview.md).

```quiz
Q: What does this print?
> String a = "ab";
> String x = "a";
> String c = x + "b";
> System.out.println((a == "a" + "b") + " " + (a == c));
- false false
- true true
+ true false
- false true
? "a" + "b" is a compile-time constant, so it is the pooled "ab". x + "b" is built at run time, so it is a new object.

Q: Why is a String a good HashMap key?
- It is stored in the pool
+ It cannot change, so its hash never changes, and the hash is cached after the first call
- Its equals method is a reference check
- It is the only class allowed as a key
? Immutability keeps the entry in the right bucket and makes the cached hash valid.

Q: What is the right fix for s += part inside a loop of 100,000 iterations?
- Declare s as final
- Call s.intern() each time
+ Use a StringBuilder and append, then call toString once
- Use StringBuffer for thread safety
? Each += copies the whole string, so the loop is quadratic. A single + outside loops is fine.
```

---

## C13. Why do `equals` and `hashCode` go together?

**Spine:** A hash collection finds the bucket with `hashCode`, then compares inside it with `equals`. If equal objects have different hashes, the collection looks in the wrong bucket and misses.

**Analogy:** A library with shelves by first letter. If two copies of the same book are filed under different letters, a search under one letter never finds the other. **Breaks at:** a library has a human who might look elsewhere. A `HashMap` never does.

### Level 1: What breaks if I override only `equals`?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The default `hashCode` is based on identity, so two equal objects usually have different hashes and land in different buckets. A `HashSet` then holds duplicates and `contains` returns false for an equal object.

**Example (run on JDK 25.0.3):**

```java
class Tx {
    String id;
    Tx(String id) { this.id = id; }
    @Override public boolean equals(Object o) { return o instanceof Tx t && t.id.equals(id); }
}
Set<Tx> s = new HashSet<>();
s.add(new Tx("1")); s.add(new Tx("1"));
System.out.println(s.size());   // 2 (almost always). With hashCode = id.hashCode(): 1
```

"Almost always" because two identity hashes can collide by chance.

**Interviewer follows up:** "What exactly is the contract?"

</details>

### Level 2: What is the contract, and what about mutable fields?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The contract: equal objects must have equal hash codes. Unequal objects may share a hash, but that slows the map. `hashCode` must give the same value while the fields used in `equals` do not change. `equals` must be reflexive, symmetric, transitive and consistent, and `x.equals(null)` is `false`.

**Mutable keys:** If a key's fields change after it is put in a map, its hash changes, and the entry stays in the old bucket. Run on JDK 25.0.3: a `List<Integer>` used as a key and then appended to gave `get` as `null`, and the map still had size 1. The entry is unreachable but not freed.

**Interviewer follows up:** "How does `HashMap` actually store entries?"

</details>

### Level 3: What does `HashMap` do inside, and what goes wrong with JPA entities?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `HashMap` spreads the hash (high bits XOR low bits), picks a bucket by `hash & (n - 1)` and walks the chain comparing with `equals`. The table size is always a power of two so that `hash & (n - 1)` equals the remainder `hash % n` without a division. The mask uses only the low bits, so without the spread, hash codes that differ only in their high bits would all land in the same bucket. XOR-ing the high 16 bits into the low bits lets them count. The default load factor is 0.75: when the entry count passes 0.75 times the table size, the table doubles and every entry is placed again, which is an O(n) pause for that one `put`. If you know the size up front, create the map with enough capacity (entries / 0.75, rounded up) to skip the resizes. A bucket with 8 or more entries becomes a balanced tree (Java 8) only when the table has at least 64 slots. Otherwise the table resizes. So a bad `hashCode` that returns a constant puts every key in one bucket. Keys that are `Comparable` keep lookups at O(log n) in the tree. Keys that are not `Comparable` fall back to searching the whole tree, so a lookup costs O(n).

**Measured (run on JDK 25.0.3):** a `HashSet` whose keys all return the hash 42, doing 2,000 `contains` calls: 84 ms with 10,000 non-`Comparable` keys, and 713 ms with 40,000 (the cost grows with the number of keys). The same keys made `Comparable`: 13 ms and about 0 ms. A `HashSet` of 100,000 such entities would be slow for every `contains`.

**JPA:** An entity's `id` is `null` before `persist`. If `equals` and `hashCode` use the `id`, the hash changes when the id is assigned, and an entity already in a `HashSet` is lost. Common fixes: use a natural business key if there is a stable one, or use `equals` on the id (when not null) with a constant `hashCode`. The constant is a deliberate trade: it is fine for the small sets that entities usually sit in (the lines of one order), and it is wrong for a large set or map of entities. For large sets key by the id value (`Set<Long>`) instead. Do not let Lombok `@Data` or `@EqualsAndHashCode` touch lazy associations, since they trigger loads.

**Hibernate proxies:** For a lazy association, Hibernate returns a generated subclass of your entity. `proxy.getClass()` is that subclass and not `Order.class`. So a `getClass() != o.getClass()` check in `equals`, or `getClass().hashCode()` as the constant, makes a proxy and the real entity with the same id unequal and gives them different hashes, which breaks the contract. Use a fixed constant (for example `return 31;`), and in `equals` use `instanceof Order` (or `Hibernate.getClass(o)`) and read the id through the getter, because a proxy's own fields are empty until it loads.

**Interviewer follows up:** "Why use `getClass()` and not `instanceof` in `equals`?" *With `instanceof`, a subclass instance can equal a parent instance in one direction, which breaks symmetry. Records and final classes avoid the issue. For JPA entities the proxy subclass is the exception: `instanceof` is the safer test there.*

</details>

**What-if:** Add `hashCode` returning `id.hashCode()` and then change `id` after adding the object to the set. Predict `contains`. *It returns false: the hash changed, but the entry is still in the old bucket.*

**Trap:** "Same hash means equal." Equal objects have the same hash. The reverse is not true.

**When not to:** Do not hand-write them when a `record` fits (the compiler generates both over all components). Do not base them on mutable fields.

**Pushback:** *Interviewer: "Just use the IDE to generate both."* Reply: "Fine for plain values. For entities the generated version uses every field and can load lazy collections or break when ids are assigned, so choose the fields on purpose."

**If you come from:** C# `Equals` and `GetHashCode` have the same contract, and the compiler warns when you override one. Python needs `__eq__` and `__hash__`, and defining `__eq__` alone makes the class unhashable. JavaScript `Map` uses reference equality for object keys.

**Version line:** Treeified buckets: Java 8. `Objects.hash` and `Objects.equals`: Java 7. Records: Java 16.

**Revise the basics:** [equals, hashCode, immutable](03-dsa-and-interview/oops/equals-hashcode-immutable.md).

```quiz
Q: A class overrides equals by id but not hashCode. Two equal objects are added to a HashSet. What is the size?
- Always 1
+ Usually 2, because the identity-based hashes send them to different buckets
- 0
- A ConcurrentModificationException
? The default hashCode uses identity. It is "usually", not "always", because two identity hashes can coincide.

Q: A List<Integer> key is put in a HashMap and then a value is added to the list. What does get(key) return?
- The original value
+ null, because the hash changed and the entry is in the old bucket
- A ConcurrentModificationException
- The entry is removed automatically
? The entry stays in the map but is unreachable by normal lookup. Do not mutate keys.

Q: A HashSet holds 100,000 entities that all return the same hashCode and are not Comparable. What does contains cost?
- O(1)
- O(log n)
+ O(n), because the tree cannot order them and the lookup searches the bucket
- It throws an exception
? Treeified buckets only stay fast for Comparable keys. A constant hash is a trade for small sets only.

Q: Why is getClass().hashCode() a poor constant hash for a Hibernate entity?
- Class.hashCode is slow
+ A lazy proxy is a generated subclass, so it returns a different class and a different hash than the real entity
- It changes after persist
- It cannot be called on entities
? Use a fixed literal, and instanceof or Hibernate.getClass in equals.

Q: Which is the sound rule for a JPA entity?
- Use all fields in equals and hashCode
+ Never let the hash change after persist: use a stable business key, or a constant hashCode with an id-based equals
- Skip both, because the persistence context handles it
- Use the generated id in hashCode only
? The id is null before persist and set afterwards, so an id-based hash moves. Lazy fields should never be included.
```

---

## C14. Why access modifiers, and why package-private?

**Spine:** Access modifiers limit who can depend on what, so you can change the hidden parts without breaking anyone.

**Analogy:** A hotel: the lobby is public, the staff corridor is for staff only, the safe is locked. **Breaks at:** a guest with a master key (reflection) can open anything unless the building has a stricter lock (modules).

### Level 1: What are the four levels?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `private`: this class only. Package-private (no keyword): the same package. `protected`: the same package plus subclasses. `public`: everyone. A top-level class can be only `public` or package-private.

**Example:**

```java
public class OrderService {                // part of the API
    private final Repo repo;               // detail
    void auditInternal() { }               // package-private: only the same package's helpers
    protected void onPlaced() { }          // a hook for subclasses
}
```

**Interviewer follows up:** "Why does package-private exist? Everything could be public."

</details>

### Level 2: Why package-private, and why prefer the narrowest level?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Package-private lets helper classes cooperate inside one package without becoming public API. Every public member is a promise: other code can use it, so you cannot rename or remove it without a break. Starting with the narrowest level keeps that promise small. `protected` is a promise to subclasses in other packages too, so treat it as public API.

**Protected across packages (JLS 6.6.2, run on JDK 25.0.3):** In a subclass in another package, you can call the inherited `protected` method only through a reference whose type is the subclass itself (or a sub-subclass), and through `this`. Through a reference of the parent type, it does not compile.

```java
// package a:  public class Parent { protected void hook() { } }
// package b:
public class Child extends Parent {
    void t(Parent p, Child c) {
        c.hook();   // compiles: the reference is a Child
        p.hook();   // error: hook() has protected access in Parent
    }
}
```

The reason: otherwise `Child` could reach into the protected state of any other `Parent` subclass (a `Sibling`) that it has no relationship with.

**Nested classes and `private`:** An outer class can read an inner class's `private` field, and the reverse, because the access boundary is the top-level class, not the single class. Before Java 11 the compiler generated hidden accessor methods (`access$000`) for this. Since Java 11 the JVM knows nest members ([JEP 181](https://openjdk.org/jeps/181)) and no accessors are needed ([C24](13-senior-lab/oops-why-language.md)).

**Example:** A `payment` package has `PaymentService` (public) and `RetryPolicy` and `GatewayClient` (package-private). Outside code cannot use the helpers, so you can replace them freely. If someone makes them public "for one test", they become API.

**Interviewer follows up:** "Can reflection get around this?"

</details>

### Level 3: What does reflection and the module system change?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** `setAccessible(true)` lets reflection read and write private members of classes on the classpath. Run on JDK 25.0.3, it read a private field of an application class. The module system (Java 9) adds a layer: a package must be exported to be used, and opened for deep reflection. Since Java 17 ([JEP 403](https://openjdk.org/jeps/403)) the JDK's internal packages are closed, and `setAccessible` on them throws `InaccessibleObjectException`. Old libraries need `--add-opens` on the command line.

**Example:** Hibernate with field access reads and writes private fields by reflection, which is why entities need no public setters. Spring injects into private fields the same way. Jackson also uses reflection for private fields when told to.

**Production failure:** After a move to Java 17, an old serialisation or mocking library fails with `InaccessibleObjectException: Unable to make field private final byte[] java.lang.String.value accessible`. Upgrade the library, or add `--add-opens java.base/java.lang=ALL-UNNAMED` as a stopgap.

**Interviewer follows up:** "So is `private` a security feature?" *No. It is a design feature. Security needs a boundary the code cannot cross, such as a separate process or a module that is not opened. The old in-JVM answer, the `SecurityManager`, was deprecated for removal in Java 17 and permanently disabled in Java 24 ([JEP 486](https://openjdk.org/jeps/486)).*

</details>

**What-if:** Make `RetryPolicy` public and `PaymentService` return it. Predict the effect on a later change. *Every caller can now depend on `RetryPolicy`, so renaming it is a breaking change.*

**Trap:** "`protected` means subclasses only." It also allows the whole package. And in another package a subclass reaches it only through its own type, not through a parent-typed reference.

**When not to:** Do not hide members that tests must reach just to avoid package-private. Put the test in the same package instead of making the member public.

**Pushback:** *Interviewer: "Private fields force boilerplate accessors."* Reply: "Records remove it for data. For objects with rules, the accessor or method is where the rule goes."

**If you come from:** C# `internal` is close to package-private but is per assembly. Python uses `_name` as a convention. TypeScript `private` is compile-time only, while `#name` is enforced at run time.

**Version line:** Modules: Java 9. Strong encapsulation of JDK internals by default: Java 17 (JEP 403).

**Revise the basics:** [Access modifiers](03-dsa-and-interview/oops/access-modifiers.md).

```quiz
Q: Which classes can access a protected member of OrderService?
- Subclasses only
- Classes in the same package only
+ Subclasses, and any class in the same package
- Every class in the same module
? protected includes package access. That is why it is a wider promise than most people assume.

Q: What does setAccessible(true) do to a private field of a class in your own application on Java 25 (classpath, no modules)?
- Throws InaccessibleObjectException
+ It succeeds, and you can read and write the field
- It throws only if the field is final
- It is ignored
? Strong encapsulation applies to JDK internals and to non-open named modules, not to plain classpath classes.

Q: Why does package-private exist?
- It is faster than private
+ Helper classes can cooperate inside a package without becoming public API
- It is required for interfaces
- It lets subclasses in other packages see the member
? It keeps the public surface small, so internals can change.
```
