# Why: encapsulation, abstraction, inheritance, polymorphism

Part of [OOPs, three levels of why](13-senior-lab/oops-why.md). Code on this page was compiled and run on JDK 25.0.3 unless marked otherwise.

---

## C05. Why encapsulation if getters and setters expose everything anyway?

**Spine:** Encapsulation means only the object's own methods can change its state, so the object can keep its rules true.

**Analogy:** An ATM. You press buttons and never touch the cash cassette. **Breaks at:** the ATM's walls are physical. In code, a teammate, a framework or reflection can still reach in unless the design leaves nothing to reach.

### Level 1: Why hide fields at all?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** To protect the object's rules, such as "balance never goes below zero" or "booked seats never exceed capacity". If only the class can change the fields, the rule lives in one method. If every caller can write the field, the rule must be repeated by every caller, and one of them will forget.

**Example (wallet):**

```java
// public field: any service can break the rule
wallet.balance = -50;

// encapsulated: the rule is in one place
void debit(long paise) {
    if (paise > balance) throw new IllegalStateException("insufficient balance");
    balance -= paise;
}
```

**Interviewer follows up:** "But getters and setters expose every field anyway. Isn't that the same as public?"

</details>

### Level 2: Why is a getter and setter on every field not encapsulation?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A setter for every field lets any caller put the object in any state. It only adds typing. Real encapsulation exposes behaviour, not data: "tell, don't ask". The caller says `order.addItem(item)` and the order checks stock and updates its own total. The caller does not read the list, change it and write the total back.

**Example:**

```java
// asking: the caller owns the rules
order.getItems().add(item);
order.setTotal(order.getTotal() + item.price());

// telling: the order owns the rules
order.addItem(item);     // checks stock, updates total, rejects duplicates
```

**Interviewer follows up:** "Fine. Is returning the list from a getter safe?"

</details>

### Level 3: Why do leaks happen, and how do you stop them?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Returning the internal mutable list gives the caller write access to your state. `Collections.unmodifiableList(items)` returns a read-only view, and later changes by the owner show through it. `List.copyOf(items)` (Java 10) returns an immutable snapshot and costs a copy. The copy is shallow: if `Item` is mutable, a caller who holds an `Item` can still change it, so make `Item` immutable too or copy each element. `copyOf` also throws `NullPointerException` on a null element. For JPA, the provider needs a no-argument constructor, which can be `protected`, and with field access it sets private fields by reflection. So you need no public setters.

**Example (run on JDK 25.0.3):**

```java
List<String> view = order.viewItems();   // unmodifiableList(items)
List<String> snap = order.snapshot();    // List.copyOf(items)
order.add("b");                          // owner adds a second item
// view = [a, b]   snap = [a]   view.add("z") throws UnsupportedOperationException
```

**Production failure:** Lombok `@Data` on a JPA entity generates `equals`, `hashCode` and `toString` over every field, including lazy collections. Logging the entity then triggers extra queries or a `LazyInitializationException`.

**Interviewer follows up:** "Does `private` stop reflection?"

**Answer:** No, not for your own classes. `field.setAccessible(true)` reads and writes a private field of an application class on the classpath (run on JDK 25.0.3: it returned the private value). For JDK internal classes it throws `InaccessibleObjectException` unless the package is opened with `--add-opens`. That is strong encapsulation since Java 17 ([JEP 403](https://openjdk.org/jeps/403)). A named module of your own also blocks it unless the package is opened. So `private` guards against honest mistakes, not against code that is trusted to run in your JVM. Detail in C14, [Contracts](13-senior-lab/oops-why-contracts.md).

</details>

**What-if:** Change `viewItems()` to return `items` directly. Predict what `order.viewItems().clear()` does. *It empties the order, and no rule runs.*

**Trap:** "Encapsulation means private fields with getters and setters." That describes the syntax, not the purpose.

**When not to:** A pure data carrier with no rules. A `record` has private final fields and accessors, so it is encapsulated as long as its components are immutable (`long`, `String`, another record). With a `List` or array component, the accessor hands out the same mutable object. Run on JDK 25.0.3: `new Box(list)` followed by `list.add("b")` shows `[a, b]` in the record, while a compact constructor with `xs = List.copyOf(xs);` keeps `[a]`.

**Pushback:** *Interviewer: "Encapsulation slows the team down. Public fields in a DTO are simpler."* Reply: "For an immutable carrier I agree, and a record gives that. The problem is public mutable fields on objects that have rules."

**If you come from:** C# properties with `private set`, Python `_name` (a convention only), JavaScript `#private` (enforced by the language).

**Version line:** `List.copyOf` and `Collectors.toUnmodifiableList` arrived in Java 10. Records are final in Java 16 ([JEP 395](https://openjdk.org/jeps/395)).

**Revise the basics:** [Pillars](03-dsa-and-interview/oops/pillars.md).

```quiz
Q: What does view contain at the end?
> List<String> items = new ArrayList<>(List.of("a"));
> List<String> view = Collections.unmodifiableList(items);
> List<String> snap = List.copyOf(items);
> items.add("b");
- view=[a], snap=[a]
- view=[a, b], snap=[a, b]
+ view=[a, b], snap=[a]
- view=[a], snap=[a, b]
? unmodifiableList is a read-only view of the same list. copyOf is an immutable copy taken at that moment.

Q: Which is the best example of "tell, don't ask"?
- order.getItems().add(item)
- order.setTotal(order.getTotal() + item.price())
+ order.addItem(item), where the order checks stock and updates its own total
- order.items = newItems
? The first two make the caller own the rules. The last one keeps the rules inside the order.

Q: What is the real risk of Lombok @Data on a JPA entity with a lazy collection?
- It makes the entity final
+ equals, hashCode and toString read the lazy collection, which triggers extra queries or LazyInitializationException
- It removes the no-argument constructor that JPA needs
- It makes every field public
? Generated methods use all fields. Exclude lazy associations or write equals and hashCode by hand.
```

---

## C06. Why abstraction? Why an interface with one implementation?

**Spine:** Callers depend on what a thing does, at a boundary where the "how" can change or be faked.

**Analogy:** A "Pay" screen in a shopping app. Behind it are Razorpay or PayU, and the screen does not care which. **Breaks at:** the screen works only because both providers keep the same promise. An interface cannot promise timing, retries or failure modes, so those leak.

### Level 1: Why abstraction?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Callers stop depending on one vendor or one detail. When the detail changes, or you need a fake in a test, the callers do not change. The abstraction is the line you draw around what may vary.

**Example (food order payment):**

```java
interface PaymentGateway {
    PaymentResult charge(Money amount, String upiId);
}
class RazorpayGateway implements PaymentGateway { /* HTTP call */ }
class FakeGateway implements PaymentGateway {
    public PaymentResult charge(Money amount, String upiId) { return PaymentResult.ok("T1"); }
}
```

`OrderService` takes a `PaymentGateway`. Tests pass `FakeGateway`.

**Abstraction or encapsulation?** Encapsulation hides state so that a class can enforce its rules: a `Wallet` keeps `balance` private so that only `debit` and `credit` can change it, and the balance can never go below zero ([C05](13-senior-lab/oops-why-pillars.md)). Abstraction hides the "how" behind a contract so the implementation can vary: `OrderService` knows `PaymentGateway.charge`, and not whether Razorpay or PayU is behind it. One protects the data inside one class. The other draws the line between callers and implementations.

**Interviewer follows up:** "Mockito can mock a concrete class. Why make an interface for one implementation?"

</details>

### Level 2: Why only at a boundary, and not everywhere?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** An interface with one implementation and no boundary is indirection: two files, an extra jump in the IDE, and every signature written twice. It pays off in three cases: an external system (payment, SMS), a real second implementation (in-memory against database), or a published API that must stay stable. "For testing" alone is weak, because Mockito mocks classes, including `final` ones since Mockito 5 made the inline mock maker the default. Also separate a mock (scripted, verifies calls) from a fake such as `FakeGateway` (a working simple implementation). Prefer a fake when behaviour matters, because a mock only repeats what you told it.

**Example:** `OrderService` plus `OrderServiceImpl` with nothing else implementing it for years. Nobody ever swaps it, and every change touches two files. Delete the interface and add it back the day a second implementation appears. That is a mechanical refactor in an IDE.

**Interviewer follows up:** "Spring Data repositories are interfaces. Why? And which proxy does Spring use?"

</details>

### Level 3: What does Spring do with interfaces, and what does the JVM do?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A Spring Data repository is an interface by design. At start-up Spring creates a JDK dynamic proxy (`java.lang.reflect.Proxy`) whose handler runs the derived query, so you never write the implementation. For your own beans with `@Transactional` or `@Async`, Spring Boot uses a CGLIB subclass proxy by default, so an interface is not needed (`spring.aop.proxy-target-class=true`, the default since Boot 2.0). JDK proxies need an interface.

**JVM side:** A call through an interface compiles to `invokeinterface`. If only one implementing class is loaded, HotSpot can inline the call (class hierarchy analysis) and undo that if a second class loads later. So the extra indirection is almost free at run time. The cost is in reading and changing code.

**Production failure:** On a setup with `proxyTargetClass=false`, injecting a JDK-proxied bean by its concrete class fails at start-up with a `BeanNotOfRequiredTypeException`. Boot's default avoids this.

**Interviewer follows up:** "So when do you not make an interface?" *See "When not to" below.*

</details>

**What-if:** Add a second class `PayuGateway` and change only one line in the wiring. Predict which classes change. *Only the wiring. `OrderService` and its tests stay the same.*

**Trap:** "Always program to an interface." Programme to a boundary. Interfaces for every class are noise.

**When not to:** Internal classes with one implementation and no external system, value types (records, `Money`), and anything you can extract later with an IDE refactor.

**Pushback:** *Interviewer: "Interfaces are what make code testable."* Reply: "Mockito and constructor injection make a class testable. An interface is needed when there is a second implementation or an external boundary."

**If you come from:** C# convention `IPaymentGateway` for every service is the habit to resist. Go interfaces are satisfied implicitly, so the consumer defines them. Java requires `implements`, so adding one costs an edit to the class.

**Version line:** Boot's CGLIB default: `spring.aop.proxy-target-class` is `true` since Spring Boot 2.0 ([AOP proxying reference](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)). Proxy mechanics are explained once in the Spring pages; see [Spring Boot production scenarios](13-senior-lab/spring-boot-scenarios.md).

**Revise the basics:** [Abstract vs interface](03-dsa-and-interview/oops/abstract-vs-interface.md).

```quiz
Q: A Wallet class keeps balance private and exposes debit() that refuses to go below zero. OrderService calls a PaymentGateway interface without knowing the vendor. Which is which?
- The Wallet is abstraction and the PaymentGateway is encapsulation
+ The Wallet is encapsulation (hides state to protect a rule) and the PaymentGateway is abstraction (hides the how behind a contract)
- Both are encapsulation
- Both are abstraction
? Encapsulation protects state and its rules. Abstraction lets the implementation vary behind a contract.

Q: When is an interface with a single implementation justified?
- Always, because it follows the dependency inversion principle
+ When it marks a boundary, such as an external payment system, or a second implementation is expected
- Never, interfaces are only for multiple implementations
- Only when Mockito cannot mock the class
? The boundary and the second implementation are the reasons. Mockito can mock classes, so testing alone is a weak reason.

Q: How does Spring provide the query methods of a Spring Data repository interface?
- It generates a source file at build time and compiles it
- It requires you to write a class named like the interface plus Impl for every method
+ It creates a JDK dynamic proxy at start-up whose handler runs the derived query
- It uses a CGLIB subclass of the interface
? CGLIB subclasses classes, not interfaces. A repository interface is implemented by a java.lang.reflect.Proxy.

Q: What does Spring Boot use by default for a @Transactional bean with no interface?
+ A CGLIB subclass proxy
- A JDK dynamic proxy
- No proxy, the annotation is ignored
- A bytecode rewrite of the class on disk
? Boot sets proxy-target-class to true by default (since 2.0), so class proxies work without an interface.
```

---

## C07. Why inheritance, and why does everyone say prefer composition?

**Spine:** Inheritance reuses code by tying the child to the parent's internals. Composition reuses code by holding another object and calling it, which ties you only to its public contract.

**Analogy:** A child who inherits the family shop and all its habits, against a shop that hires a supplier by contract. **Breaks at:** you can end a supplier contract. A child cannot opt out of changes in how the parent works inside.

### Level 1: Why does inheritance exist?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** It gives three things: an is-a relationship, reuse of the parent's code, and polymorphism, so a caller can use the parent type for any child. A `SavingsAccount` is an `Account`. The shared code sits in `Account`, and callers hold an `Account`.

**Example:**

```java
abstract class Account {
    private long balance;
    void deposit(long p) { balance += p; }
    protected long balance() { return balance; }
    abstract long monthlyInterest();
}
class SavingsAccount extends Account { long monthlyInterest() { return balance() / 100; } }
```

The field is `private` so a subclass cannot break the rule from [C05](13-senior-lab/oops-why-pillars.md). The subclass reads it through a `protected` method.

**Interviewer follows up:** "Then why does everyone say prefer composition?"

</details>

### Level 2: What breaks when you inherit for reuse?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The child depends on how the parent works inside, which the signatures do not show. This is the fragile base class problem. In Bloch's example, a subclass of `HashSet` counts additions by overriding `add` and `addAll`. But `HashSet.addAll` calls `add` for each element, so adding three items counts six.

**Example (run on JDK 25.0.3):**

```java
class CountingSet<E> extends HashSet<E> {
    int added;
    @Override public boolean add(E e) { added++; return super.add(e); }
    @Override public boolean addAll(Collection<? extends E> c) { added += c.size(); return super.addAll(c); }
}
// addAll(List.of("a","b","c")) -> added = 6, size = 3
```

The fix is composition: hold a `Set<E>` and forward the calls you need.

**Interviewer follows up:** "So never extend a class? How do you decide?"

</details>

### Level 3: What is the rule, and what does it cost?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A subclass depends on the parent's self-calls (which method calls which), and the next release can change them. So a class is either designed and documented for inheritance, or forbidden: make it `final`, or use `sealed` for a closed list of subclasses (Java 17). Composition costs forwarding code, which an IDE can generate. Spring extends classes that are designed for it, such as `AbstractRoutingDataSource` and `OncePerRequestFilter`.

**Spring link:** A CGLIB proxy is a generated subclass of your bean, and the two cases differ. A `final` class cannot be subclassed at all, so Spring fails at start-up when it needs a class proxy for it. A `final` method inside a non-final class is skipped silently: the proxy cannot override it, so `@Transactional` on it does nothing. The proxy mechanism is explained in the Spring pages.

**Typical failure (illustrative, invented for teaching):** A team subclasses a library's HTTP client to add logging, overriding one method. A library upgrade makes the parent call that method from a new place, and every request is logged twice.

**Interviewer follows up:** "Give me a case where inheritance breaks Liskov." *`Square extends Rectangle`: see [C16 SOLID](13-senior-lab/oops-why-design.md).*

</details>

**What-if:** Remove the `addAll` override from `CountingSet`. Predict `added`. *3, which looks right, but it relies on the same internal detail. If `HashSet.addAll` stopped calling `add`, it would count 0.*

**Trap:** "Inheritance is bad." It is right for a true is-a relationship with a base class designed for it.

**When not to use composition:** A framework template class built for subclassing, and a closed domain hierarchy such as `sealed interface PaymentResult permits Success, Failed`.

**Pushback:** *Interviewer: "Composition needs forwarding code for every method, which is worse."* Reply: "Only for the methods you use, and the cost is a few lines. Inheritance couples you to every method and to the parent's internals."

**If you come from:** Kotlin and Scala make classes final by default (`open` to extend). C# methods are non-virtual by default. Java methods are virtual unless `final`, `private` or `static`.

**Version line:** Sealed classes are final in Java 17 ([JEP 409](https://openjdk.org/jeps/409)). Source of the example: Effective Java, Item 18 (3rd edition).

**Revise the basics:** [Inheritance tricks](03-dsa-and-interview/oops/inheritance-tricks.md), [Composition vs inheritance](03-dsa-and-interview/oops/composition-vs-inheritance.md).

```quiz
Q: What does added hold?
> class CountingSet<E> extends HashSet<E> {
>   int added;
>   public boolean add(E e) { added++; return super.add(e); }
>   public boolean addAll(Collection<? extends E> c) { added += c.size(); return super.addAll(c); }
> }
> var s = new CountingSet<String>();
> s.addAll(List.of("a", "b", "c"));
- 3
+ 6
- 0
- 1
? addAll adds 3, then super.addAll calls the overridden add for each element, which adds 3 more.

Q: Why does @Transactional on a final method do nothing in a Spring bean?
- Final methods are never called by Spring
+ The CGLIB proxy is a subclass, and a final method cannot be overridden, so the proxy cannot intercept it
- Final methods run in a separate thread
- The annotation is only allowed on interface methods
? The proxy overrides your methods to add the transaction. It cannot override a final one.

Q: What does sealed give you that final does not?
- Faster method calls
+ A closed hierarchy: a fixed list of permitted subclasses. From Java 21 the compiler can also check a pattern switch over them for exhaustiveness.
- Permission to extend from any package
- Automatic equals and hashCode
? sealed (Java 17, JEP 409) lets a type be extended only by the classes it permits. Exhaustive pattern switch over sealed types needs Java 21 (JEP 441).
```

---

## C08. Why single class inheritance? How are diamonds resolved?

**Spine:** Java allows one parent class (for state) and many interfaces (for behaviour), and has fixed rules for when two inherited defaults clash.

**Analogy:** A phone with two payment apps that both claim to be the default "Pay" button. The phone asks you to choose. **Breaks at:** Java sometimes chooses for you. A method from the superclass always wins.

### Level 1: Why can a class extend only one class?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** With two parent classes, each with its own fields and constructor, it is unclear which `balance` you inherit and which constructor runs first. C++ needs virtual inheritance for this. Java avoids the problem by allowing state from one class only.

**Example:**

```java
class Wallet extends UpiAccount, CardAccount { }   // does not compile
```

Both parents could define `balance`. Then `wallet.balance` has no clear meaning.

**Interviewer follows up:** "A class can implement many interfaces. Doesn't that bring the diamond back?"

</details>

### Level 2: How does Java resolve a clash between two defaults?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Three rules, in this order. First, a method from a class (including the superclass) wins over an interface default. Second, a more specific interface wins over the one it extends. Third, if neither applies, the compiler reports an error and you override the method and choose with `Interface.super.method()`.

**Example (run on JDK 25.0.3):**

```java
interface Upi  { default String pay() { return "upi"; } }
interface Card { default String pay() { return "card"; } }
class Wallet implements Upi, Card {
    public String pay() { return Upi.super.pay() + "+" + Card.super.pay(); }  // prints upi+card
}
// class Q extends P implements B, where P has who() and B extends A both have who(): Q.who() is P's.
```

Delete the `pay()` in `Wallet` and the class does not compile.

**Two more cases the three rules do not show:**

1. An interface can cancel an inherited default by redeclaring the method as abstract: `interface B extends A { String who(); }` where `A` has `default String who()`. A class implementing `B` must now implement `who()`. Rule two (the more specific interface wins) picks `B`'s abstract version, so `A`'s default is gone for that class.
2. If a class inherits a default from one interface and an abstract method with the same signature from another, with no rule choosing one, the compiler reports an error and the class must override ([JLS 8.4.8.4](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.8.4)).

Interface constants are different from methods: if two interfaces both declare a field `MAX`, the simple name `MAX` in the implementing class is ambiguous and does not compile. Write `A.MAX` or `B.MAX`.

**Interviewer follows up:** "Why did Java add default methods at all?"

</details>

### Level 3: Why do defaults exist, and what can still go wrong?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** Java 8 needed to add `stream()` to `Collection`, `sort` to `List` and `forEach` to `Map`. A new abstract method would break every class that implements those interfaces. A default method keeps them binary compatible. Defaults hold no instance state, so the state ambiguity does not return. The JVM selects the method at run time: first the class chain, then the most specific superinterface (JVMS 5.4.3.3 and 5.4.6).

**Production failure:** A library adds a default method `describe()` to an interface in version 2. Your class implements that interface and another one with its own `describe()`. Without recompiling, it fails at run time with `IncompatibleClassChangeError: Conflicting default methods`. With recompiling, it fails at compile time.

**Interviewer follows up:** "Abstract class or interface now that interfaces have defaults?" *Answered in C10, [Contracts](13-senior-lab/oops-why-contracts.md): a class can hold state and constructors, an interface cannot.*

</details>

**What-if:** In the `Q extends P implements B` case, delete `who()` from `P`. Predict the result. *`B.who()`, because the more specific interface now wins.*

**Trap:** "Java has no multiple inheritance." It has multiple inheritance of type and of behaviour through defaults. It has none of state.

**When not to:** Do not use default methods as a base class in disguise to share logic across unrelated types. Keep them for evolving an interface without breaking implementers.

**Pushback:** *Interviewer: "Defaults turn interfaces into abstract classes, so why have both?"* Reply: "Interfaces still have no instance state or constructors, and a class can implement many of them."

**If you come from:** C# 8 added default interface methods. Python resolves diamonds automatically by C3 linearisation, so you never choose. Java makes you choose.

**Version line:** Default and static interface methods: Java 8. Private interface methods: Java 9. Method selection: [JVMS 5.4.6](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html#jvms-5.4.6).

**Revise the basics:** [Abstract vs interface](03-dsa-and-interview/oops/abstract-vs-interface.md), [Inheritance tricks](03-dsa-and-interview/oops/inheritance-tricks.md).

```quiz
Q: What does new Q().who() return?
> interface A { default String who() { return "A"; } }
> interface B extends A { default String who() { return "B"; } }
> class P { public String who() { return "P"; } }
> class Q extends P implements B { }
- A
- B
+ P
- Compile error
? Rule one: a method inherited from a class wins over an interface default.

Q: Two interfaces give the same default method to a class that does not override it. What happens?
- The first interface in the implements list wins
- The method is abstract
+ Compile error. The class must override it, and may call Interface.super.method()
- A run-time exception on the first call
? There is no automatic choice when neither rule one nor rule two applies.

Q: Why does Java allow only one superclass?
- Performance of method dispatch
- The JVM cannot load two classes
+ Two parents would bring two sets of fields and constructors, so inherited state would be ambiguous
- Multiple inheritance of any kind is forbidden in Java
? Interfaces carry no instance state, so many of them are safe.
```

---

## C09. Why polymorphism? How does the JVM dispatch?

**Spine:** The compiler picks the method signature. The JVM picks the implementation from the object's real class.

**Analogy:** One "Pay" button, and the behaviour depends on whether the wallet behind it is UPI or card. **Breaks at:** the button is decided at run time. Which overload of `pay(...)` you meant is decided at compile time, from the declared types of the arguments.

### Level 1: Why polymorphism?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** It replaces `if (type == ...)` chains. A new type is added without editing the callers, so the code is open for extension. The caller says `method.pay(amount)` and each type does its own work.

**Example:**

```java
// before: every new method type edits this
if (type.equals("UPI")) upi.pay(a); else if (type.equals("CARD")) card.pay(a);

// after: add a class, change nothing here
paymentMethod.pay(amount);
```

**Interviewer follows up:** "How does the JVM know which `pay` to run?"

</details>

### Level 2: What is decided at compile time and what at run time?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** The compiler uses declared types to choose the signature (overload resolution). At run time, `invokevirtual` looks up that signature in the actual class's method table. Only instance methods are looked up at run time. Fields and `static` methods are resolved by the declared type, so a child's field or static method hides the parent's but does not override it. A `private` method is not inherited and cannot be overridden: a call to it inside the parent always runs the parent's version (the JVM calls it with `invokespecial`, or `invokevirtual` on a nestmate since Java 11, but with no override lookup).

| Decided at | What |
|------------|------|
| Compile time | Which overload (`f(Object)` or `f(String)`), field access, static method calls |
| Run time | Which override of an instance method runs |

**Example (run on JDK 25.0.3):**

```java
Par p = new Chi();   // Chi extends Par, both have name, s() and m()
p.name   // "par"      field: declared type
p.s()    // "Par.s"    static: declared type
p.m()    // "Chi.m"    instance method: real type
```

**Interviewer follows up:** "What does `f(null)` call when there is `f(Object)` and `f(String)`?"

</details>

### Level 3: What does a virtual call cost, and what are the override rules?

<details>
<summary>Model answer, example, next question</summary>

**Say it:** A virtual call loads the object's class, reads the method from its table and jumps, so it costs a few instructions. HotSpot profiles each call site. A site that sees one or two classes is inlined behind a class check. A site that sees three or more (megamorphic) usually falls back to the table lookup and loses inlining, although HotSpot can still inline a receiver that dominates the profile. This matters only in hot loops. The override rules protect callers compiled against the parent: same signature, return type the same or narrower, no broader checked exceptions, and access not narrower. A covariant return is implemented by a compiler-generated bridge method with the parent's return type.

**Constructor trap:** An overridable method called from a parent constructor runs on the child before the child's fields are set. The example and the rule are in [C03](13-senior-lab/oops-why-class-object.md).

**Upcasting and downcasting:** `Par p = new Chi();` is an upcast. It is implicit and always safe, and the object does not change, only the declared type through which you see it. `Chi c = (Chi) p;` is a downcast. The compiler allows it because a `Par` might be a `Chi`, and the JVM checks it at run time (`checkcast`), so it throws `ClassCastException` when the object is not a `Chi`. Guard it with a pattern: `if (p instanceof Chi c) { c.chiOnly(); }` (final in Java 16, [JEP 394](https://openjdk.org/jeps/394)). A cast between two unrelated classes, such as `(String) someInteger`, is a compile error. A downcast in business code usually means the parent type is missing an operation: add the method to the parent or interface and let dispatch choose, or use a sealed type with a pattern `switch` when the set of cases is closed.

**Example (run on JDK 25.0.3): payments**

```java
interface Payment { long amount(); }
record Upi(long amount, String vpa) implements Payment { }
record Card(long amount, String last4) implements Payment { }

Payment p = new Upi(500, "rohit@okbank");   // upcast: no cast needed, always safe
p.amount();                                 // fine: amount() is on Payment
// p.vpa();                                 // compile error: Payment has no vpa()

Card c = (Card) p;                          // compiles, but the object is a Upi
// ClassCastException: class Upi cannot be cast to class Card

static String describe(Payment p) {         // safe downcast with a pattern
    if (p instanceof Upi u)  return "UPI to " + u.vpa();
    if (p instanceof Card c) return "Card ending " + c.last4();
    return "unknown";
}
// describe(new Upi(500, "rohit@okbank")) -> "UPI to rohit@okbank"
// describe(new Card(900, "4242"))        -> "Card ending 4242"
```

If many methods need `describe`-style `instanceof` chains, move the behaviour into the type: add `String describe()` to `Payment` and let each record implement it, so a new payment type cannot be forgotten.

**Overload order (JLS 15.12.2):** widening first, then boxing, then varargs. `g(5)` with `g(long)`, `g(Integer)` and `g(int...)` calls `g(long)`.

**Production failure:** A class declares `boolean equals(Money m)`. It overloads `equals(Object)` and does not override it. A `HashSet` ignores it. `@Override` would have caught it at compile time.

**Interviewer follows up:** "Why covariant returns and narrower exceptions? Why is that the Liskov principle?" *A caller written against the parent must keep working with any child. A narrower return type or fewer exceptions never surprises that caller. A broader exception would. See [C16 SOLID](13-senior-lab/oops-why-design.md).*

</details>

**What-if:** Add `static String f(Integer i)` next to `f(String)` and call `f(null)`. Predict the result. *Compile error: reference to `f` is ambiguous. With `f(Object)` and `f(String)`, `String` is more specific and is chosen.*

**Trap:** "Overloading is compile-time polymorphism." People use the phrase, but the interview question is usually which decision happens when. Say it as a split: the signature is fixed at compile time, the implementation at run time.

**When not to:** Do not build a class hierarchy for two cases that will not grow. A `switch` over a `sealed` type (Java 21) is clearer when the set of cases is closed and operations keep being added.

**Pushback:** *Interviewer: "Virtual calls are slow. Make everything final."* Reply: "HotSpot inlines monomorphic and bimorphic sites and uses class hierarchy analysis, so the gain is rarely measurable. Measure with JMH first."

**If you come from:** C# methods are non-virtual unless marked `virtual`, so there is no accidental override. In Python, every method call is looked up at run time, and there is no overload by type.

**Version line:** Override and overload rules are stable across Java versions. `invokevirtual`: [JVMS 6.5](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-6.html#jvms-6.5.invokevirtual). Overload phases: [JLS 15.12.2](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12.2). Pattern `switch` over sealed types is final in Java 21 ([JEP 441](https://openjdk.org/jeps/441)).

**Revise the basics:** [Polymorphism tricks](03-dsa-and-interview/oops/polymorphism-tricks.md), [Inheritance tricks](03-dsa-and-interview/oops/inheritance-tricks.md).

```quiz
Q: What does this print?
> class Par { String name = "par"; static String s() { return "Par.s"; } String m() { return "Par.m"; } }
> class Chi extends Par { String name = "chi"; static String s() { return "Chi.s"; } String m() { return "Chi.m"; } }
> Par p = new Chi();
> System.out.println(p.name + " " + p.s() + " " + p.m());
- chi Chi.s Chi.m
+ par Par.s Chi.m
- par Par.s Par.m
- chi Par.s Chi.m
? Fields and static methods use the declared type (Par). Only the instance method m() is dispatched on the real type.

Q: Which method is called?
> static String f(Object o) { return "Object"; }
> static String f(String s) { return "String"; }
> Object x = "hi";
> f(x);
+ f(Object), because overloads are chosen from the declared type of the argument
- f(String), because the real object is a String
- Compile error
- It depends on the JVM
? Overload resolution happens at compile time, and the declared type of x is Object.

Q: Chi and Other both extend Par. What happens here?
> Par p = new Other();
> Chi c = (Chi) p;
- Compile error, because the types are unrelated
- c is null
+ ClassCastException at run time, because the object is an Other and not a Chi
- It works, and c sees only the Par methods
? The compiler allows a downcast from Par to Chi. The JVM checks the real class at run time. Use instanceof with a pattern to guard it.

Q: Money declares equals(Money m) with no @Override. What happens in a HashSet of Money?
- It works, because the method is named equals
+ The set calls equals(Object), which is still the inherited identity version, so equal values are treated as different
- Compile error
- A run-time ClassCastException
? The method overloads equals instead of overriding it. @Override would have made the compiler reject it.
```
