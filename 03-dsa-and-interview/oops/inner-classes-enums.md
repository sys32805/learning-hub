# Inner classes & Enums

**Level:** Service + Product  
**Examples you can run:** [14. Nested classes, lambdas and enums with behaviour](03-dsa-and-interview/oops/examples.md?id=_14-nested-classes-lambdas-and-enums-with-behaviour), with real output.

---

## Types of nested classes

| Type | Needs outer instance? | Can have static members? |
|------|----------------------|--------------------------|
| Static nested | No | Yes |
| Inner (non-static) | Yes | No (until newer Java nuances) |
| Local | Inside method | Limited |
| Anonymous | One-off | No name |

```java
class Outer {
  private int x = 1;
  class Inner { void show(){ System.out.println(x); } }
  static class Nested { void show(){ System.out.println("nested"); } }
}
```

```java
Runnable r = new Runnable() {
  public void run(){ System.out.println("anon"); }
};
```

**Practical example (an order with all four kinds):**

```java
class Order {
  private final String id;
  private final List<String> items = new ArrayList<>();
  private Order(String id) { this.id = id; }

  static class Builder {                              // static nested: builds an Order, needs no Order yet
    private String id; private final List<String> items = new ArrayList<>();
    Builder id(String id) { this.id = id; return this; }
    Builder item(String i) { items.add(i); return this; }
    Order build() { Order o = new Order(id); o.items.addAll(items); return o; }
  }

  class Line {                                        // inner: one line of THIS order, reads its id
    final String item;
    Line(String item) { this.item = item; }
    String label() { return id + " / " + item; }
  }

  List<String> labels() {
    class Formatter {                                 // local: only this method needs it
      String fmt(String s) { return "- " + s.toUpperCase(); }
    }
    Formatter f = new Formatter();
    List<String> out = new ArrayList<>();
    for (String i : items) out.add(f.fmt(new Line(i).label()));
    return out;
  }
}

Order o = new Order.Builder().id("O-9").item("pizza").item("coke").build();
o.labels();                                           // [- O-9 / PIZZA, - O-9 / COKE]
Runnable reminder = new Runnable() {                  // anonymous: a one-off task
  public void run() { System.out.println("rate your order O-9"); }
};
```

**Result:** each kind sits next to the code that uses it. `Builder` is static because it exists before any order does. `Line` is inner because a line makes no sense without its order. `Formatter` is local because nothing outside `labels()` needs it.

---

## Why use them?

- Logical grouping  
- Encapsulation of helper types  
- Event listeners / adapters (anonymous / lambda now)  

**Practical example (button listener, old and new style):** `payButton.addActionListener(new ActionListener() { public void actionPerformed(ActionEvent e) { pay(); } });` is the anonymous-class style. Since Java 8 the same listener is `payButton.addActionListener(e -> pay());`, because `ActionListener` has one abstract method.

---

## Enums

```java
enum Status {
  NEW, RUNNING, DONE;
  public boolean isTerminal(){ return this == DONE; }
}
```

- Enum constants are `public static final` instances  
- Can have fields, methods, constructors (private)  
- Comparable, Singleton-per-constant  
- Prefer enum over `int` constants  

**Practical example (order status with rules):**

```java
enum OrderStatus {
  PLACED("Order placed"), PAID("Payment received"), SHIPPED("On the way"), DELIVERED("Delivered"), CANCELLED("Cancelled");

  private final String label;                         // data per constant
  OrderStatus(String label) { this.label = label; }   // private constructor
  String label() { return label; }

  boolean canMoveTo(OrderStatus next) {               // a rule per status, in one place
    return switch (this) {
      case PLACED    -> next == PAID || next == CANCELLED;
      case PAID      -> next == SHIPPED || next == CANCELLED;
      case SHIPPED   -> next == DELIVERED;
      case DELIVERED, CANCELLED -> false;
    };
  }
}

OrderStatus.PAID.label();                             // Payment received
OrderStatus.PAID.canMoveTo(OrderStatus.SHIPPED);      // true
OrderStatus.DELIVERED.canMoveTo(OrderStatus.CANCELLED); // false: no cancelling after delivery
OrderStatus.valueOf("SHIPPED");                       // SHIPPED
```

**Result:** with `static final int PAID = 2;`, a method `setStatus(int s)` accepts `setStatus(42)`. With the enum, only the five real statuses compile, and the "what can follow what" rule lives in one switch. If you add a status, the `switch` stops compiling until you handle it.

### Enum tricks

**Q:** Can enum extend class?  
**A:** No — implicitly extends `Enum`. Can implement interfaces.

**Practical example:** `enum PaymentMode implements FeeRule { UPI { public long fee(long a) { return 0; } }, CARD { public long fee(long a) { return a * 2 / 100; } } }`. Code that accepts any `FeeRule` accepts `PaymentMode.CARD`.

**Q:** Enum singleton?  
**A:** Yes — Josh Bloch: safest singleton (`INSTANCE`).

**Practical example:** `enum IdGenerator { INSTANCE; private final AtomicLong next = new AtomicLong(1000); long nextId() { return next.incrementAndGet(); } }`. `IdGenerator.INSTANCE.nextId()` returns 1001, 1002 and so on, and neither reflection nor deserialisation can create a second generator that would hand out duplicate ids.

**Q:** `ordinal()` in DB?  
**A:** Risky if order changes — store `name()` or explicit code field.

**Practical example:** `OrderStatus` is stored with JPA's default `@Enumerated(EnumType.ORDINAL)`, so `PAID` is saved as `1`. A developer inserts `CONFIRMED` after `PLACED`. Now `1` reads back as `CONFIRMED`, and every paid order in the database looks unpaid, with no error. `@Enumerated(EnumType.STRING)` stores `"PAID"` and survives reordering.

**Q:** Switch on enum?  
**A:** Yes — exhaustiveness helps (esp. newer Java).

---

## Trick questions

**Q:** Can outer access private of inner?  
**A:** Yes (and vice versa).

**Practical example:** `Order.Builder.build()` above writes `o.items`, a private field of `Order`, and calls the private constructor `new Order(id)`. Only nested classes can do that, which is what makes the builder the only way to create an order.

**Q:** Memory leak with inner class?  
**A:** Non-static inner holds outer reference — don’t keep long-lived inner if outer is heavy.

**Practical example:** a `ReportScreen` holds 200 MB of chart data and registers `new Listener()` (an inner class) with an app-wide event bus that lives forever. After the screen closes, the listener still holds `ReportScreen.this`, so the 200 MB is never freed. Make the listener `static` (pass only what it needs) and unregister it when the screen closes.

**Q:** Lambda vs anonymous class?  
**A:** Lambda doesn’t create new `this`; can’t shadow outer `this` the same way; more concise for functional interfaces.

**Practical example:** inside an `OrderService` method, `Runnable r1 = () -> System.out.println(this);` prints the `OrderService`, while `Runnable r2 = new Runnable() { public void run() { System.out.println(this); } };` prints the anonymous object (`OrderService$1@...`). Code that calls `this.save()` inside a lambda calls the service's method, as you would expect.

Next: [Design patterns](03-dsa-and-interview/oops/design-patterns.md)
