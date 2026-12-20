# OOPs examples you can run

Every OOPs topic on this site, as one small, complete program. Each one uses an everyday scenario (wallet, payments, bookings), shows the real output, says what to notice, and gives one change to try.

**How to run any example:** copy the code into a file with the class name (for example `WalletDemo.java`) and run `java WalletDemo.java`. Java 11 or later runs a single file without `javac`. All programs below were run on JDK 25.0.3, and the output shown is the real output.

| # | Topic | Example |
|---|-------|---------|
| 1 | Encapsulation | [Wallet that cannot go negative](03-dsa-and-interview/oops/examples.md?id=_1-encapsulation-a-wallet-that-protects-its-balance) |
| 2 | Abstraction | [Checkout that does not know the payment vendor](03-dsa-and-interview/oops/examples.md?id=_2-abstraction-checkout-that-does-not-know-the-vendor) |
| 3 | Inheritance | [Savings and current accounts](03-dsa-and-interview/oops/examples.md?id=_3-inheritance-savings-and-current-accounts) |
| 4 | Runtime polymorphism | [Email, SMS and push notifications](03-dsa-and-interview/oops/examples.md?id=_4-runtime-polymorphism-one-loop-many-notification-types) |
| 5 | Overloading vs overriding | [Fare calculator](03-dsa-and-interview/oops/examples.md?id=_5-overloading-vs-overriding-a-fare-calculator) |
| 6 | static, and method hiding | [Ticket counter and loggers](03-dsa-and-interview/oops/examples.md?id=_6-static-members-and-method-hiding) |
| 7 | Constructors and init order | [What runs first](03-dsa-and-interview/oops/examples.md?id=_7-constructors-this-super-and-initialisation-order) |
| 8 | final and immutability | [final list vs immutable Money](03-dsa-and-interview/oops/examples.md?id=_8-final-and-immutability) |
| 9 | Abstract class vs interface | [Notifier template and default methods](03-dsa-and-interview/oops/examples.md?id=_9-abstract-class-vs-interface) |
| 10 | Composition vs inheritance | [The counting-set bug](03-dsa-and-interview/oops/examples.md?id=_10-composition-vs-inheritance-the-counting-set-bug) |
| 11 | equals and hashCode | [Duplicate users in a HashSet](03-dsa-and-interview/oops/examples.md?id=_11-equals-and-hashcode-duplicate-users-in-a-hashset) |
| 12 | Pass by value | [Why swap does not work](03-dsa-and-interview/oops/examples.md?id=_12-pass-by-value-why-swap-does-not-work) |
| 13 | String | [== vs equals, StringBuilder](03-dsa-and-interview/oops/examples.md?id=_13-string-equals-pool-and-stringbuilder) |
| 14 | Inner classes and enums | [Order builder and fee enum](03-dsa-and-interview/oops/examples.md?id=_14-nested-classes-lambdas-and-enums-with-behaviour) |
| 15 | Generics | [Type-safe max and copy](03-dsa-and-interview/oops/examples.md?id=_15-generics-bounded-max-and-pecs-copy) |
| 16 | Exceptions | [Payment declined and auto-close](03-dsa-and-interview/oops/examples.md?id=_16-exceptions-custom-checked-exception-and-try-with-resources) |
| 17 | SOLID | [Discounts (OCP, DIP) and Square (LSP)](03-dsa-and-interview/oops/examples.md?id=_17-solid-open-closed-dependency-inversion-and-liskov) |
| 18 | Design patterns | [Singleton, Builder, Factory, Strategy](03-dsa-and-interview/oops/examples.md?id=_18-design-patterns-singleton-builder-factory-strategy) |
| 19 | Multithreading | [Lost updates on a shared counter](03-dsa-and-interview/oops/examples.md?id=_19-multithreading-lost-updates-on-a-shared-counter) |

Theory for each topic is on the [OOPs home](03-dsa-and-interview/oops/README.md) pages. For "why" questions three levels deep, see [OOPs, three levels of why](13-senior-lab/oops-why.md).

---

## 1. Encapsulation: a wallet that protects its balance

The balance is `private`, so the only way to change it is through `credit` and `debit`, which enforce the rule "never below zero".

```java
public class WalletDemo {
    static class Wallet {
        private long balance;                       // hidden: no one outside can write it

        void credit(long paise) {
            if (paise <= 0) throw new IllegalArgumentException("amount must be positive");
            balance += paise;
        }

        void debit(long paise) {
            if (paise > balance) throw new IllegalStateException("insufficient balance");
            balance -= paise;
        }

        long balance() { return balance; }          // read-only view
    }

    public static void main(String[] args) {
        Wallet w = new Wallet();
        w.credit(500);
        w.debit(200);
        System.out.println("balance = " + w.balance());
        try {
            w.debit(1000);
        } catch (IllegalStateException e) {
            System.out.println("rejected: " + e.getMessage());
        }
        System.out.println("balance still = " + w.balance());
        // w.balance = -50;   // does not compile: balance has private access
    }
}
```

Output:

```text
balance = 300
rejected: insufficient balance
balance still = 300
```

**Notice:** the rule lives in one method. If `balance` were public, every caller would have to remember the rule, and one of them would forget.

**Try this:** make `balance` public and write `w.balance = -50;` in `main`. It compiles, and the wallet is now in a state the business does not allow.

---

## 2. Abstraction: checkout that does not know the vendor

`Checkout` depends only on the `PaymentGateway` interface. Switching from Razorpay to PayU, or to a fake in tests, changes one line in `main` and nothing in `Checkout`.

```java
public class CheckoutDemo {
    interface PaymentGateway {
        String charge(long paise, String upiId);    // WHAT it does, not HOW
    }

    static class RazorpayGateway implements PaymentGateway {
        public String charge(long paise, String upiId) { return "razorpay txn for " + paise + " to " + upiId; }
    }

    static class PayuGateway implements PaymentGateway {
        public String charge(long paise, String upiId) { return "payu txn for " + paise + " to " + upiId; }
    }

    static class FakeGateway implements PaymentGateway {   // for unit tests: no network
        public String charge(long paise, String upiId) { return "fake-ok"; }
    }

    static class Checkout {
        private final PaymentGateway gateway;
        Checkout(PaymentGateway gateway) { this.gateway = gateway; }
        String pay(long paise, String upiId) { return gateway.charge(paise, upiId); }
    }

    public static void main(String[] args) {
        System.out.println(new Checkout(new RazorpayGateway()).pay(49900, "asha@okbank"));
        System.out.println(new Checkout(new PayuGateway()).pay(49900, "asha@okbank"));
        System.out.println(new Checkout(new FakeGateway()).pay(49900, "asha@okbank"));
    }
}
```

Output:

```text
razorpay txn for 49900 to asha@okbank
payu txn for 49900 to asha@okbank
fake-ok
```

**Notice:** encapsulation (example 1) hides *state* to protect a rule. Abstraction hides *how* something is done, so the implementation can change.

**Try this:** add a `PhonePeGateway` class. You do not edit `Checkout` at all.

---

## 3. Inheritance: savings and current accounts

Both accounts *are* accounts. The shared code (deposit, balance) is written once in the parent. Each child adds what is different.

```java
public class AccountDemo {
    static abstract class Account {
        private final String id;
        private long balance;

        Account(String id) { this.id = id; }

        void deposit(long paise) { balance += paise; }
        protected long balance() { return balance; }
        String id() { return id; }

        abstract long monthlyInterest();             // each child decides

        String summary() { return id + " balance=" + balance + " interest=" + monthlyInterest(); }
    }

    static class SavingsAccount extends Account {
        SavingsAccount(String id) { super(id); }    // parent constructor first
        long monthlyInterest() { return balance() / 100; }          // 1 %
    }

    static class CurrentAccount extends Account {
        CurrentAccount(String id) { super(id); }
        long monthlyInterest() { return 0; }                        // no interest
        @Override String summary() { return super.summary() + " (business)"; }   // extend parent's method
    }

    public static void main(String[] args) {
        Account s = new SavingsAccount("SB-1");
        Account c = new CurrentAccount("CA-1");
        s.deposit(100_000);
        c.deposit(100_000);
        System.out.println(s.summary());
        System.out.println(c.summary());
        System.out.println(s instanceof Account);
    }
}
```

Output:

```text
SB-1 balance=100000 interest=1000
CA-1 balance=100000 interest=0 (business)
true
```

**Notice:** `balance` is `private` even in the parent, so a child cannot break the parent's rules. Children read it through the `protected` method. `super.summary()` reuses the parent's code and adds to it.

**Try this:** remove `monthlyInterest()` from `CurrentAccount`. The compiler refuses, because the parent declared it `abstract`.

---

## 4. Runtime polymorphism: one loop, many notification types

The loop calls `send` on a `Notification`. Which `send` runs is decided at run time by the real object.

```java
import java.util.List;

public class NotifyDemo {
    interface Notification { String send(String user); }

    static class Email implements Notification { public String send(String u) { return "email to " + u + "@mail.com"; } }
    static class Sms   implements Notification { public String send(String u) { return "SMS to " + u + "'s phone"; } }
    static class Push  implements Notification { public String send(String u) { return "push to " + u + "'s app"; } }

    public static void main(String[] args) {
        List<Notification> channels = List.of(new Email(), new Sms(), new Push());
        for (Notification n : channels) {
            System.out.println(n.getClass().getSimpleName() + " -> " + n.send("asha"));
        }
    }
}
```

Output:

```text
Email -> email to asha@mail.com
Sms -> SMS to asha's phone
Push -> push to asha's app
```

**Notice:** there is no `if (type == "SMS")`. Adding WhatsApp is one new class, and the loop does not change. This is the Open/Closed principle in practice.

**Try this:** add `class WhatsApp implements Notification` and put it in the list.

---

## 5. Overloading vs overriding: a fare calculator

Overloading means same name, different parameters, chosen by the **compiler** from the declared types. Overriding means same signature in a child, chosen by the **JVM** from the real object.

```java
public class FareDemo {
    static class FareCalculator {
        // overloads: chosen at compile time
        String fare(int km)                { return "int km: " + (km * 10); }
        String fare(double km)             { return "double km: " + (km * 10); }
        String fare(int km, boolean night) { return "night: " + (km * 15); }
        String fare(Object o)              { return "Object version"; }
        String fare(String code)           { return "String version"; }
    }

    static class Ride { String name() { return "ride"; } }
    static class PremiumRide extends Ride { @Override String name() { return "premium ride"; } }

    public static void main(String[] args) {
        FareCalculator f = new FareCalculator();
        System.out.println(f.fare(5));
        System.out.println(f.fare(5.0));
        System.out.println(f.fare(5, true));

        Object code = "AIRPORT";
        System.out.println(f.fare(code));     // declared type is Object
        System.out.println(f.fare("AIRPORT"));
        System.out.println(f.fare(null));     // String is more specific than Object

        Ride r = new PremiumRide();           // override: real object decides
        System.out.println(r.name());
    }
}
```

Output:

```text
int km: 50
double km: 50.0
night: 75
Object version
String version
String version
premium ride
```

**Notice:** `f.fare(code)` prints `Object version` although the object is a `String`. Overloads use the declared type. `r.name()` prints `premium ride` although `r` is declared as `Ride`. Overrides use the real object.

**Try this:** add `String fare(Integer i)` and call `f.fare(null)`. It no longer compiles, because `String` and `Integer` are equally specific.

---

## 6. static members and method hiding

A `static` field has one copy for the class. A `static` method is not overridden: a child's static method with the same signature *hides* the parent's, and the declared type decides which runs.

```java
public class StaticDemo {
    static class Ticket {
        private static int issued = 0;      // one counter shared by all tickets
        private final int number;           // one per ticket

        Ticket() { issued++; number = issued; }
        int number() { return number; }
        static int issued() { return issued; }
    }

    static class Logger {
        static String log()   { return "Logger.log (static)"; }
        String instanceLog()  { return "Logger.instanceLog"; }
    }

    static class FileLogger extends Logger {
        static String log()   { return "FileLogger.log (static)"; }   // hides, does not override
        @Override String instanceLog() { return "FileLogger.instanceLog"; }
    }

    public static void main(String[] args) {
        Ticket a = new Ticket(), b = new Ticket(), c = new Ticket();
        System.out.println("ticket numbers: " + a.number() + ", " + b.number() + ", " + c.number());
        System.out.println("issued: " + Ticket.issued());

        Logger ref = new FileLogger();
        System.out.println(ref.log());          // static: declared type Logger
        System.out.println(ref.instanceLog());  // instance: real object FileLogger
    }
}
```

Output:

```text
ticket numbers: 1, 2, 3
issued: 3
Logger.log (static)
FileLogger.instanceLog
```

**Notice:** `issued` is shared, `number` is per object. Calling a static method through an instance (`ref.log()`) compiles but is misleading, so IDEs warn about it. Write `Logger.log()`.

**Try this:** remove `static` from `issued`. Every ticket then shows number 1, because each object gets its own counter.

---

## 7. Constructors, this(), super() and initialisation order

This program prints every step, so you can see exactly what runs first.

```java
public class InitOrderDemo {
    static class Vehicle {
        static { System.out.println("1. Vehicle static block (once, when the class loads)"); }
        { System.out.println("3. Vehicle instance block"); }
        Vehicle() { System.out.println("4. Vehicle constructor"); }
    }

    static class Car extends Vehicle {
        static { System.out.println("2. Car static block"); }
        private String model = initModel();
        { System.out.println("6. Car instance block"); }

        Car() { this("basic"); System.out.println("8. Car() no-arg constructor"); }   // this(...) chains
        Car(String model) {
            super();                                                                  // runs Vehicle first
            this.model = model;
            System.out.println("7. Car(String) constructor, model=" + model);
        }

        private String initModel() { System.out.println("5. Car field initialiser"); return "unset"; }
    }

    public static void main(String[] args) {
        new Car();
        System.out.println("--- second object: static blocks do not run again ---");
        new Car("sport");
    }
}
```

Output:

```text
1. Vehicle static block (once, when the class loads)
2. Car static block
3. Vehicle instance block
4. Vehicle constructor
5. Car field initialiser
6. Car instance block
7. Car(String) constructor, model=basic
8. Car() no-arg constructor
--- second object: static blocks do not run again ---
3. Vehicle instance block
4. Vehicle constructor
5. Car field initialiser
6. Car instance block
7. Car(String) constructor, model=sport
```

**Notice:** the order is parent static, child static, then for each object: parent instance part and constructor, child field initialisers and instance blocks (in the order written), child constructor body. `this(...)` and `super(...)` must be the first statement (until Java 25 relaxed it for code that does not use `this`).

**Try this:** add a constructor `Vehicle(int wheels)` and delete `Vehicle()`. `Car` stops compiling, because `super()` has no no-argument constructor to call.

---

## 8. final and immutability

`final` fixes the *reference*, not the object. An immutable object needs every field final, no setters, and copies of anything mutable.

```java
import java.util.ArrayList;
import java.util.List;

public class FinalDemo {
    record Money(long paise) {                       // all fields final, no setters
        Money {
            if (paise < 0) throw new IllegalArgumentException("negative");
        }
        Money plus(Money other) { return new Money(paise + other.paise); }   // returns a NEW object
    }

    record Order(String id, List<String> items) {
        Order { items = List.copyOf(items); }        // defensive copy: caller cannot change it later
    }

    public static void main(String[] args) {
        final List<String> cart = new ArrayList<>();
        cart.add("pizza");                           // allowed: the list itself is mutable
        // cart = new ArrayList<>();                 // does not compile: the reference is final
        System.out.println("final list: " + cart);

        Money a = new Money(500);
        Money b = a.plus(new Money(250));
        System.out.println("a = " + a + ", b = " + b);   // a did not change

        List<String> items = new ArrayList<>(List.of("pizza"));
        Order o = new Order("O1", items);
        items.add("coke");                           // caller changes its own list
        System.out.println("order items: " + o.items());
        try {
            o.items().add("fries");
        } catch (UnsupportedOperationException e) {
            System.out.println("cannot change order items: UnsupportedOperationException");
        }
    }
}
```

Output:

```text
final list: [pizza]
a = Money[paise=500], b = Money[paise=750]
order items: [pizza]
cannot change order items: UnsupportedOperationException
```

**Notice:** `plus` does not change `a`, it returns a new `Money`, the same way `String.concat` works. Immutable objects are safe to share between threads and to use as map keys.

**Try this:** delete the `Order { items = List.copyOf(items); }` line. The order then shows `[pizza, coke]`, because it holds the caller's list.

---

## 9. Abstract class vs interface

The abstract class holds **state and a fixed algorithm** (template method). The interfaces add **capabilities** that any class can have. When two interfaces give the same default method, the class must choose.

```java
public class NotifierDemo {
    interface Retryable { default String retryPolicy() { return "retry 3 times"; } }
    interface Trackable { default String retryPolicy() { return "retry until delivered"; } }

    static abstract class BaseNotifier {
        private int sent = 0;                                   // state: only a class can hold it
        public final String notify(String user) {               // fixed steps for every subclass
            sent++;
            return "[" + sent + "] " + format(user);
        }
        protected abstract String format(String user);          // the step each subclass fills in
    }

    static class SmsNotifier extends BaseNotifier implements Retryable, Trackable {
        protected String format(String user) { return "SMS to " + user; }
        @Override public String retryPolicy() {                 // two defaults clash: must override
            return Retryable.super.retryPolicy() + ", then " + Trackable.super.retryPolicy();
        }
    }

    public static void main(String[] args) {
        SmsNotifier n = new SmsNotifier();
        System.out.println(n.notify("asha"));
        System.out.println(n.notify("ravi"));
        System.out.println(n.retryPolicy());
    }
}
```

Output:

```text
[1] SMS to asha
[2] SMS to ravi
retry 3 times, then retry until delivered
```

**Notice:** the counter `sent` needs an abstract class, because interfaces cannot have instance fields. `notify` is `final`, so no subclass can skip the counting step.

**Try this:** delete `retryPolicy()` from `SmsNotifier`. It fails to compile: "inherits unrelated defaults for retryPolicy()".

---

## 10. Composition vs inheritance: the counting-set bug

A set that counts how many items were added. The inheritance version gives the wrong answer because it depends on how `HashSet` works inside.

```java
import java.util.*;

public class CompositionDemo {
    // inheritance: tied to HashSet's internals
    static class CountingSetBad<E> extends HashSet<E> {
        int added = 0;
        @Override public boolean add(E e) { added++; return super.add(e); }
        @Override public boolean addAll(Collection<? extends E> c) { added += c.size(); return super.addAll(c); }
    }

    // composition: holds a Set and forwards to it
    static class CountingSetGood<E> {
        private final Set<E> inner = new HashSet<>();
        int added = 0;
        boolean add(E e) { added++; return inner.add(e); }
        boolean addAll(Collection<? extends E> c) { added += c.size(); return inner.addAll(c); }
        int size() { return inner.size(); }
    }

    public static void main(String[] args) {
        CountingSetBad<String> bad = new CountingSetBad<>();
        bad.addAll(List.of("a", "b", "c"));
        System.out.println("inheritance: added = " + bad.added + ", size = " + bad.size());

        CountingSetGood<String> good = new CountingSetGood<>();
        good.addAll(List.of("a", "b", "c"));
        System.out.println("composition: added = " + good.added + ", size = " + good.size());
    }
}
```

Output:

```text
inheritance: added = 6, size = 3
composition: added = 3, size = 3
```

**Notice:** `HashSet.addAll` calls `add` for each element, so the subclass counts every item twice. The composed version calls the inner set's methods, which never call back into our class. This is why "prefer composition" is advice and inheritance should be used only for a true IS-A with a parent designed for it.

**Try this:** in the composed class, replace `HashSet` with `TreeSet`. Nothing else changes. With inheritance you would have to rewrite the class.

---

## 11. equals and hashCode: duplicate users in a HashSet

`HashSet` uses `hashCode` to find the bucket and `equals` to compare inside it. Override one without the other and the set breaks.

```java
import java.util.*;

public class EqualsHashDemo {
    static class UserOnlyEquals {                 // equals but no hashCode: broken
        final String email;
        UserOnlyEquals(String email) { this.email = email; }
        @Override public boolean equals(Object o) {
            return o instanceof UserOnlyEquals u && u.email.equals(email);
        }
    }

    static class User {                           // both: correct
        final String email;
        User(String email) { this.email = email; }
        @Override public boolean equals(Object o) {
            return o instanceof User u && u.email.equals(email);
        }
        @Override public int hashCode() { return email.hashCode(); }
    }

    record UserRecord(String email) { }           // a record generates both for you

    public static void main(String[] args) {
        Set<UserOnlyEquals> broken = new HashSet<>();
        broken.add(new UserOnlyEquals("asha@mail.com"));
        broken.add(new UserOnlyEquals("asha@mail.com"));
        System.out.println("only equals:     size = " + broken.size());

        Set<User> ok = new HashSet<>();
        ok.add(new User("asha@mail.com"));
        ok.add(new User("asha@mail.com"));
        System.out.println("equals+hashCode: size = " + ok.size()
                + ", contains = " + ok.contains(new User("asha@mail.com")));

        Set<UserRecord> rec = new HashSet<>(List.of(new UserRecord("asha@mail.com")));
        System.out.println("record:          contains = " + rec.contains(new UserRecord("asha@mail.com")));
    }
}
```

Output:

```text
only equals:     size = 2
equals+hashCode: size = 1, contains = true
record:          contains = true
```

**Notice:** without `hashCode`, the two equal users get different identity hashes and land in different buckets, so the set keeps both. (Very rarely two identity hashes collide, so "size = 2" is almost always, not always.)

**Try this:** use `User` as a key, then change its `email` field after adding it (remove `final` first). `contains` returns `false`, because the hash changed but the entry stayed in the old bucket.

---

## 12. Pass by value: why swap does not work

Java copies every argument. For an object, the copy is the *reference*, so the method can change the object but cannot make the caller's variable point somewhere else.

```java
import java.util.*;

public class PassByValueDemo {
    static void addItem(List<String> list) { list.add("coke"); }            // changes the object
    static void replace(List<String> list) { list = new ArrayList<>(); list.add("tea"); }   // changes the copy
    static void swap(String a, String b)   { String t = a; a = b; b = t; }
    static void addTen(int n)              { n += 10; }

    public static void main(String[] args) {
        List<String> cart = new ArrayList<>(List.of("pizza"));
        addItem(cart);
        System.out.println("after addItem: " + cart);
        replace(cart);
        System.out.println("after replace: " + cart);

        String x = "A", y = "B";
        swap(x, y);
        System.out.println("after swap: x=" + x + ", y=" + y);

        int qty = 1;
        addTen(qty);
        System.out.println("after addTen: qty=" + qty);
    }
}
```

Output:

```text
after addItem: [pizza, coke]
after replace: [pizza, coke]
after swap: x=A, y=B
after addTen: qty=1
```

**Notice:** "Java passes objects by reference" is the wrong answer in an interview. Java passes *references by value*. `replace` pointed its own copy at a new list, and the caller never saw it.

**Try this:** make `replace` return the new list and assign it: `cart = replace(cart);`. That is how you "return" a new object in Java.

---

## 13. String: ==, equals, pool and StringBuilder

```java
public class StringDemo {
    public static void main(String[] args) {
        String a = "upi";
        String b = "upi";                    // same literal: same pooled object
        String c = new String("upi");        // forced new object
        String d = "u" + "pi";               // compile-time constant: pooled
        String part = "u";
        String e = part + "pi";              // built at run time: new object

        System.out.println("a == b      : " + (a == b));
        System.out.println("a == c      : " + (a == c));
        System.out.println("a.equals(c) : " + a.equals(c));
        System.out.println("a == d      : " + (a == d));
        System.out.println("a == e      : " + (a == e));
        System.out.println("a == e.intern(): " + (a == e.intern()));

        String s = "pay";
        s.concat("ment");                    // result thrown away: String is immutable
        System.out.println("s after concat: " + s);
        s = s.concat("ment");
        System.out.println("s reassigned  : " + s);

        StringBuilder sb = new StringBuilder();
        for (int i = 1; i <= 5; i++) sb.append(i).append(i < 5 ? "," : "");
        System.out.println("built: " + sb);
    }
}
```

Output:

```text
a == b      : true
a == c      : false
a.equals(c) : true
a == d      : true
a == e      : false
a == e.intern(): true
s after concat: pay
s reassigned  : payment
built: 1,2,3,4,5
```

**Notice:** `==` compares references and `equals` compares text. Always use `equals` for strings. `s.concat(...)` does not change `s`, it returns a new string. In a loop, `StringBuilder` avoids creating a new string on every step.

**Try this:** compare `a == e` with `a.equals(e)`. Only `equals` gives the answer you want.

---

## 14. Nested classes, lambdas and enums with behaviour

A static nested `Builder`, an inner class that reads the outer object, a lambda, and an enum whose constants carry data and their own logic.

```java
import java.util.*;

public class NestedEnumDemo {
    enum PaymentMode {
        UPI(0), CARD(2), WALLET(1) {
            @Override long fee(long amount) { return Math.min(amount * percent / 100, 500); }   // capped
        };

        final int percent;
        PaymentMode(int percent) { this.percent = percent; }
        long fee(long amount) { return amount * percent / 100; }
    }

    static class Order {
        private final String id;
        private final List<String> items;
        private Order(Builder b) { id = b.id; items = List.copyOf(b.items); }

        static class Builder {                         // static nested: no link to an Order
            private String id;
            private final List<String> items = new ArrayList<>();
            Builder id(String id) { this.id = id; return this; }
            Builder item(String i) { items.add(i); return this; }
            Order build() { return new Order(this); }
        }

        class Line {                                   // inner: belongs to one Order
            String first() { return id + ": " + items.get(0); }
        }

        @Override public String toString() { return id + " " + items; }
    }

    public static void main(String[] args) {
        Order o = new Order.Builder().id("O-7").item("pizza").item("coke").build();
        System.out.println(o);
        Order.Line line = o.new Line();                // needs an Order object
        System.out.println(line.first());

        Comparator<String> byLength = (x, y) -> Integer.compare(x.length(), y.length());   // lambda
        List<String> names = new ArrayList<>(List.of("ravi", "asha", "kiran", "jo"));
        names.sort(byLength);
        System.out.println(names);

        for (PaymentMode m : PaymentMode.values())
            System.out.println(m + " fee on 100000 = " + m.fee(100_000) + ", ordinal=" + m.ordinal());
        System.out.println(PaymentMode.valueOf("CARD").fee(5_000));
    }
}
```

Output:

```text
O-7 [pizza, coke]
O-7: pizza
[jo, ravi, asha, kiran]
UPI fee on 100000 = 0, ordinal=0
CARD fee on 100000 = 2000, ordinal=1
WALLET fee on 100000 = 500, ordinal=2
100
```

**Notice:** an enum is a class: it has fields, a constructor and methods, and one constant (`WALLET`) overrides `fee`. `ordinal()` is the position, which is why storing enums in a database by ordinal breaks when someone reorders them. `List.sort` is stable, so `ravi` stays before `asha` (same length).

**Try this:** call `PaymentMode.valueOf("NETBANKING")`. It throws `IllegalArgumentException`.

---

## 15. Generics: bounded max and PECS copy

```java
import java.util.*;

public class GenericsDemo {
    // bound: T must be comparable, so compareTo is allowed
    static <T extends Comparable<? super T>> T max(List<T> list) {
        T best = list.get(0);
        for (T x : list) if (x.compareTo(best) > 0) best = x;
        return best;
    }

    // PECS: read from a producer (extends), write into a consumer (super)
    static <T> void copy(List<? extends T> src, List<? super T> dst) {
        for (T x : src) dst.add(x);
    }

    record Price(long paise) implements Comparable<Price> {
        public int compareTo(Price o) { return Long.compare(paise, o.paise); }
    }

    public static void main(String[] args) {
        System.out.println(max(List.of(4, 9, 2)));
        System.out.println(max(List.of("upi", "card", "wallet")));
        System.out.println(max(List.of(new Price(500), new Price(1200))));

        List<Integer> ints = List.of(1, 2, 3);
        List<Number> numbers = new ArrayList<>();
        copy(ints, numbers);                          // Integers into a list of Number
        System.out.println(numbers);

        List<String> names = new ArrayList<>();
        // names.add(42);                             // compile error: generics catch it early
        System.out.println(new ArrayList<String>().getClass() == new ArrayList<Integer>().getClass());
    }
}
```

Output:

```text
9
wallet
Price[paise=1200]
[1, 2, 3]
true
```

**Notice:** the last line is `true` because of type erasure: at run time both are just `ArrayList`. The type check happens only at compile time.

**Try this:** remove `extends Comparable<? super T>` from `max`. It stops compiling, because a plain `T` has no `compareTo`.

---

## 16. Exceptions: custom checked exception and try-with-resources

```java
public class ExceptionDemo {
    static class PaymentDeclinedException extends Exception {     // checked: caller must handle
        PaymentDeclinedException(String msg) { super(msg); }
    }

    static class BankConnection implements AutoCloseable {
        private final String name;
        BankConnection(String name) { this.name = name; System.out.println("open " + name); }
        void charge(long paise) throws PaymentDeclinedException {
            if (paise > 10_000) throw new PaymentDeclinedException("limit exceeded: " + paise);
            System.out.println("charged " + paise);
        }
        @Override public void close() { System.out.println("close " + name); }
    }

    static String pay(long paise) {
        try (BankConnection a = new BankConnection("bank-A");
             BankConnection b = new BankConnection("bank-B")) {
            b.charge(paise);
            return "paid";
        } catch (PaymentDeclinedException e) {
            return "declined (" + e.getMessage() + ")";
        } finally {
            System.out.println("finally runs either way");
        }
    }

    public static void main(String[] args) {
        System.out.println(pay(5_000));
        System.out.println("---");
        System.out.println(pay(50_000));
    }
}
```

Output:

```text
open bank-A
open bank-B
charged 5000
close bank-B
close bank-A
finally runs either way
paid
---
open bank-A
open bank-B
close bank-B
close bank-A
finally runs either way
declined (limit exceeded: 50000)
```

**Notice:** resources close automatically, in reverse order (B before A), *before* the `catch` block runs. `finally` runs on success and on failure. A checked exception forces the caller to decide what a declined payment means.

**Try this:** change `extends Exception` to `extends RuntimeException`. The `throws` clause is no longer required. In Spring, this is also the difference between a transaction that rolls back (unchecked) and one that commits (checked) by default.

---

## 17. SOLID: open-closed, dependency inversion and Liskov

```java
public class SolidDemo {
    // O and D: Checkout depends on the Discount abstraction; new discounts need no edit to Checkout
    interface Discount { long apply(long paise); }
    static class FestivalDiscount implements Discount { public long apply(long p) { return p * 90 / 100; } }
    static class FirstOrderDiscount implements Discount { public long apply(long p) { return Math.max(p - 10_000, 0); } }
    static class NoDiscount implements Discount { public long apply(long p) { return p; } }

    static class Checkout {
        private final Discount discount;
        Checkout(Discount d) { discount = d; }
        long total(long paise) { return discount.apply(paise); }
    }

    // L: Square is not a safe substitute for a mutable Rectangle
    static class Rectangle {
        protected int w, h;
        void setWidth(int x)  { w = x; }
        void setHeight(int x) { h = x; }
        int area() { return w * h; }
    }
    static class Square extends Rectangle {
        @Override void setWidth(int x)  { w = x; h = x; }
        @Override void setHeight(int x) { w = x; h = x; }
    }
    static int resizeTo5x4(Rectangle r) { r.setWidth(5); r.setHeight(4); return r.area(); }

    public static void main(String[] args) {
        System.out.println(new Checkout(new FestivalDiscount()).total(100_000));
        System.out.println(new Checkout(new FirstOrderDiscount()).total(100_000));
        System.out.println(new Checkout(new NoDiscount()).total(100_000));

        System.out.println("Rectangle area: " + resizeTo5x4(new Rectangle()));
        System.out.println("Square area:    " + resizeTo5x4(new Square()));   // caller expected 20
    }
}
```

Output:

```text
90000
90000
100000
Rectangle area: 20
Square area:    16
```

**Notice:** adding `FirstOrderDiscount` needed no change to `Checkout` (Open/Closed), and `Checkout` depends on an interface, not a concrete class (Dependency Inversion). `Square` compiles fine as a `Rectangle`, but code written for rectangles gets 16 instead of 20. That is a Liskov violation: a child must work wherever the parent is expected.

**Try this:** make the shapes immutable records with only `area()`. The Liskov problem disappears, because there are no setters whose promise a square could break.

---

## 18. Design patterns: Singleton, Builder, Factory, Strategy

```java
import java.util.*;

public class PatternsDemo {
    // Singleton: an enum is the safest form (one instance, safe against reflection and serialisation)
    enum AppConfig {
        INSTANCE;
        private final Map<String, String> values = Map.of("currency", "INR");
        String get(String key) { return values.get(key); }
    }

    // Builder: readable construction with many optional fields
    static class Pizza {
        private final String size; private final boolean cheese; private final List<String> toppings;
        private Pizza(Builder b) { size = b.size; cheese = b.cheese; toppings = List.copyOf(b.toppings); }
        static Builder builder(String size) { return new Builder(size); }
        static class Builder {
            private final String size; private boolean cheese; private final List<String> toppings = new ArrayList<>();
            Builder(String size) { this.size = size; }
            Builder extraCheese() { cheese = true; return this; }
            Builder topping(String t) { toppings.add(t); return this; }
            Pizza build() { return new Pizza(this); }
        }
        @Override public String toString() { return size + (cheese ? " +cheese " : " ") + toppings; }
    }

    // Strategy + Factory: pick the shipping rule by name at run time
    interface Shipping { long cost(long weightGrams); }
    static Shipping shippingFor(String type) {                       // factory method
        return switch (type) {
            case "standard" -> g -> 4_000;
            case "express"  -> g -> 4_000 + g / 100;
            case "free"     -> g -> 0;
            default -> throw new IllegalArgumentException("unknown shipping: " + type);
        };
    }

    public static void main(String[] args) {
        System.out.println(AppConfig.INSTANCE.get("currency") + ", same instance: "
                + (AppConfig.INSTANCE == AppConfig.valueOf("INSTANCE")));

        System.out.println(Pizza.builder("large").extraCheese().topping("olives").topping("corn").build());
        System.out.println(Pizza.builder("small").build());

        for (String t : List.of("standard", "express", "free"))
            System.out.println(t + " shipping for 2500 g = " + shippingFor(t).cost(2_500));
    }
}
```

Output:

```text
INR, same instance: true
large +cheese [olives, corn]
small []
standard shipping for 2500 g = 4000
express shipping for 2500 g = 4025
free shipping for 2500 g = 0
```

**Notice:** each pattern removes one specific pain. The builder replaces a constructor with many parameters. The strategy replaces an `if` chain on shipping type, and the factory picks the strategy from a name. In Spring you rarely write a singleton by hand, because every bean is one per container.

**Try this:** add a `"same-day"` case to `shippingFor`. No caller changes.

---

## 19. Multithreading: lost updates on a shared counter

Four threads each add 100,000 to three counters: a plain `int`, a `synchronized` one and an `AtomicInteger`.

```java
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public class CounterDemo {
    static int plain = 0;
    static int locked = 0;
    static final AtomicInteger atomic = new AtomicInteger();

    static synchronized void incLocked() { locked++; }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(4);
        for (int t = 0; t < 4; t++) {
            pool.submit(() -> {
                for (int i = 0; i < 100_000; i++) {
                    plain++;                     // read, add, write: threads overwrite each other
                    incLocked();                 // one thread at a time
                    atomic.incrementAndGet();    // atomic compare-and-set, no lock
                }
            });
        }
        pool.shutdown();
        pool.awaitTermination(10, TimeUnit.SECONDS);
        System.out.println("expected     = 400000");
        System.out.println("plain        = " + plain + (plain < 400_000 ? "  (updates lost)" : ""));
        System.out.println("synchronized = " + locked);
        System.out.println("atomic       = " + atomic.get());
    }
}
```

Output (the `plain` number changes on every run):

```text
expected     = 400000
plain        = 263114  (updates lost)
synchronized = 400000
atomic       = 400000
```

**Notice:** `plain++` is three steps (read, add, write), so two threads can read the same value and one update is lost. `synchronized` and `AtomicInteger` both give the exact answer. Making `plain` `volatile` would not fix it: `volatile` makes writes visible but does not make `++` atomic.

**Try this:** change the pool to `newFixedThreadPool(1)`. All three counters are then correct, because only one thread runs.

---

Next: back to the [OOPs home](03-dsa-and-interview/oops/README.md), or practise interviewer follow-ups in [OOPs, three levels of why](13-senior-lab/oops-why.md).
