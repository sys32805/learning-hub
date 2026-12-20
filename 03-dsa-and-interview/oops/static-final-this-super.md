# static, final, this, super

**Level:** High frequency in every company  
**Examples you can run:** [6. static members and method hiding](03-dsa-and-interview/oops/examples.md?id=_6-static-members-and-method-hiding), [7. Constructors, this(), super() and initialisation order](03-dsa-and-interview/oops/examples.md?id=_7-constructors-this-super-and-initialisation-order), [8. final and immutability](03-dsa-and-interview/oops/examples.md?id=_8-final-and-immutability), with real output.

---

## `static`

Belongs to **class**, not instance. Loaded with class. Shared across objects.

```java
class Counter {
  static int count;
  static void inc(){ count++; }
}
```

**Practical example (order numbers and GST rate):** every order needs a unique number, and every order uses the same GST rate.

```java
class Order {
  static final double GST = 0.18;          // one value for all orders: a constant
  private static int nextNumber = 1001;    // one counter shared by all orders
  private final int number;                // one per order
  private final long amount;

  Order(long amount) { this.amount = amount; this.number = nextNumber++; }
  long totalWithGst() { return Math.round(amount * (1 + GST)); }
  static boolean isValidAmount(long a) { return a > 0 && a <= 1_00_000; }   // needs no object
  int number() { return number; }
}

new Order(500).number();       // 1001
new Order(800).number();       // 1002
new Order(500).totalWithGst(); // 590
Order.isValidAmount(0);        // false, called on the class, no Order needed
```

**Result:** `nextNumber` and `GST` exist once, while `number` and `amount` exist per order. Note: `nextNumber++` is not thread-safe. With many request threads, use an `AtomicInteger` or a database sequence.

### Tricks

**Q:** Can static method use `this`?  
**A:** No — no instance context.

**Practical example:** inside `static boolean isValidAmount(long a)` you cannot read `this.amount`: the method is called as `Order.isValidAmount(0)`, so there is no order whose amount it could mean.

**Q:** Can static method be overridden?  
**A:** No — hidden. See [polymorphism tricks](03-dsa-and-interview/oops/polymorphism-tricks.md).

**Q:** Static block vs instance block?  
**A:** Static block runs once at class load. Instance block runs every object creation before constructor.

**Practical example:**

```java
class CurrencyRates {
  static final Map<String, Double> RATES = new HashMap<>();
  static {                                   // once, when the class is first used
    RATES.put("USD", 83.2);
    RATES.put("EUR", 90.1);
    System.out.println("rates loaded");
  }
  { System.out.println("new converter"); }   // every new object, before the constructor body
}
new CurrencyRates(); new CurrencyRates();
// rates loaded / new converter / new converter
```

**Q:** Order of init?  
**A:** Super static → child static → super instance → super ctor → child instance → child ctor.

See the [initialisation-order example](03-dsa-and-interview/oops/examples.md?id=_7-constructors-this-super-and-initialisation-order), which prints each step.

---

## `final`

| On | Meaning |
|----|---------|
| variable | cannot reassign |
| method | cannot override |
| class | cannot extend |

```java
final class MathUtils {}
final int MAX = 10;
final List<String> list = new ArrayList<>();
list.add("a"); // OK — reference final, object mutable
```

**Practical example (one of each in a banking app):**

```java
final class AccountNumber {                    // final class: nobody can subclass and fake an account number
  private final String value;                  // final field: set once in the constructor
  AccountNumber(String v) { if (!v.matches("\\d{10}")) throw new IllegalArgumentException(v); value = v; }
  String value() { return value; }
}

class Transfer {
  final String audit() { return "logged"; }    // final method: every transfer type must audit the same way
}

void send(final long amount) {                 // final parameter: cannot be reassigned by mistake
  // amount = 0;                               // compile error
}
```

**Result:** a subclass of `Transfer` cannot skip the audit, an `AccountNumber` cannot change after it is checked, and nobody can create `class FakeAccountNumber extends AccountNumber`.

### Tricks

**Q:** `final` reference means immutable object?  
**A:** No — only reference can’t change. Object can mutate unless class is immutable.

**Practical example:** `private final List<String> blockedCards = new ArrayList<>();` in a fraud service. `blockedCards = new ArrayList<>()` does not compile, but `blockedCards.clear()` works and unblocks every card. If the list must not change, use `List.copyOf(...)` or `List.of(...)`.

**Q:** Blank final?  
**A:** `final` field assigned once in constructor / instance block.

**Practical example:** `private final String createdBy;` with no value at the declaration, set in the constructor from the logged-in user. Each order gets its own value, and it can never change after that.

---

## `this` / `super`

```java
class A {
  int x;
  A(int x){ this.x = x; }
}
class B extends A {
  B(int x){ super(x); }
  void show(){ super.toString(); }
}
```

**Practical example (notifications):**

```java
class Notification {
  protected final String to;
  Notification(String to) { this.to = to; }                 // this.to = field, to = parameter
  String text() { return "Hello " + to; }
}

class OtpNotification extends Notification {
  private final String otp;
  OtpNotification(String to, String otp) {
    super(to);                                              // parent sets 'to' first
    this.otp = otp;
  }
  @Override String text() { return super.text() + ", your OTP is " + otp; }   // reuse parent text
}

new OtpNotification("Asha", "4821").text();   // Hello Asha, your OTP is 4821
```

**Result:** `this.to` separates the field from the parameter with the same name. `super(to)` lets the parent set its own part. `super.text()` reuses the parent's greeting instead of copying it.

### Tricks

**Q:** `this()` and `super()` together?  
**A:** Impossible in same constructor — both need first line.

**Q:** `super` to call parent static?  
**A:** Unusual; static should be called with class name.

Next: [equals / hashCode / immutable](03-dsa-and-interview/oops/equals-hashcode-immutable.md)
