# SOLID principles (Java interviews)

**Level:** Product / senior-junior filter  
**Examples you can run:** [17. SOLID](03-dsa-and-interview/oops/examples.md?id=_17-solid-open-closed-dependency-inversion-and-liskov), with real output.

---

## S — Single Responsibility

One class = one reason to change.

```java
// Bad: OrderService saves DB + sends email + prints PDF
// Good:
class OrderRepository { void save(Order o){} }
class OrderMailer { void send(Order o){} }
```

**Trick:** “One method only?” → No — one **responsibility / reason to change**.

**Practical example (salary slip):** three teams touch salary code: HR changes allowances, the finance team changes tax rules, and the design team changes the PDF layout.

```java
// Bad: one class, three teams editing it, every change risks the other two
class SalaryService {
  long gross(Employee e)  { return e.basic() + e.hra(); }
  long tax(long gross)    { return gross > 50_000 ? gross / 10 : 0; }
  String pdf(Employee e)  { return "<pdf>" + e.name() + "</pdf>"; }
}

// Good: one reason to change per class
class PayCalculator { long gross(Employee e) { return e.basic() + e.hra(); } }          // HR
class TaxCalculator { long tax(long gross) { return gross > 50_000 ? gross / 10 : 0; } } // finance
class SlipRenderer  { String pdf(Employee e, long net) { return "<pdf>" + e.name() + " " + net + "</pdf>"; } } // design
```

**Result:** when the tax slab changes, only `TaxCalculator` and its tests change. A tax change can no longer break the PDF, and two teams do not edit the same file in the same sprint.

---

## O — Open/Closed

Open for extension, closed for modification.

```java
interface Discount { double apply(double price); }
class FestiveDiscount implements Discount {
  public double apply(double p){ return p*0.9; }
}
```

Add new discount without editing old classes.

**Practical example (new coupon types every month):**

```java
interface Coupon { long apply(long cart); }
class FlatOff    implements Coupon { public long apply(long c) { return Math.max(c - 100, 0); } }
class PercentOff implements Coupon { public long apply(long c) { return c * 80 / 100; } }
class BuyAbove   implements Coupon { public long apply(long c) { return c >= 1000 ? c - 200 : c; } }   // added in March

class Checkout {                          // written once, never edited for new coupons
  long total(long cart, Coupon c) { return c.apply(cart); }
}
new Checkout().total(1200, new BuyAbove());   // 1000
```

**Result:** adding `BuyAbove` in March did not touch `Checkout`, `FlatOff` or `PercentOff`, so the coupons that already worked could not break. The bad version is a `switch (couponType)` inside `Checkout` that someone edits every month.

---

## L — Liskov Substitution

Subclass must replace parent without breaking callers.

**Violation:** Child throws unexpected exception or weakens parent contract.

**Practical example (refunds):**

```java
class PaymentMethod {
  String refund(long amount) { return "refunded " + amount; }      // promise: refunds work
}
class GiftCard extends PaymentMethod {
  @Override String refund(long amount) { throw new UnsupportedOperationException("gift cards are non-refundable"); }
}

String cancelOrder(PaymentMethod pm, long amount) { return pm.refund(amount); }   // written for any PaymentMethod
cancelOrder(new PaymentMethod(), 500);   // refunded 500
cancelOrder(new GiftCard(), 500);        // UnsupportedOperationException at run time
```

**Result:** `cancelOrder` compiles for every `PaymentMethod` and crashes for one of them. Fix the design: put `refund` only on a `RefundablePayment` interface, so the compiler stops a gift card from being passed where a refund is needed.

---

## I — Interface Segregation

Many small interfaces > one fat interface.

```java
interface Workable { void work(); }
interface Eatable { void eat(); }
// Robot implements Workable only
```

**Practical example (printers in an office app):**

```java
// Fat interface: a basic printer is forced to "support" fax and scan
interface Machine { void print(String doc); void scan(String doc); void fax(String doc); }
class BasicPrinter implements Machine {
  public void print(String d) { /* ok */ }
  public void scan(String d)  { throw new UnsupportedOperationException(); }   // forced
  public void fax(String d)   { throw new UnsupportedOperationException(); }   // forced
}

// Segregated: each device implements only what it does
interface Printer { void print(String doc); }
interface Scanner { void scan(String doc); }
class BasicPrinter2 implements Printer { public void print(String d) { } }
class OfficeMachine implements Printer, Scanner { public void print(String d) { } public void scan(String d) { } }
```

**Result:** code that needs scanning asks for a `Scanner`, so the compiler rejects a basic printer there. With the fat interface the mistake is found only when a user presses "Scan".

---

## D — Dependency Inversion

Depend on abstractions; inject implementations.

```java
class OrderService {
  private final OrderRepository repo;
  OrderService(OrderRepository repo){ this.repo = repo; }
}
```

**Practical example (notifications in tests and production):**

```java
interface Notifier { void send(String to, String msg); }               // owned by the business code
class SmtpNotifier implements Notifier { public void send(String t, String m) { /* real email */ } }
class FakeNotifier implements Notifier {                               // for tests
  final List<String> sent = new ArrayList<>();
  public void send(String t, String m) { sent.add(t + ": " + m); }
}

class OrderService {
  private final Notifier notifier;                                     // depends on the interface
  OrderService(Notifier n) { notifier = n; }
  void confirm(String user) { notifier.send(user, "order confirmed"); }
}

FakeNotifier fake = new FakeNotifier();
new OrderService(fake).confirm("asha");
fake.sent;                                                             // [asha: order confirmed]
```

**Result:** production wires `new OrderService(new SmtpNotifier())` (Spring does this for you), and the test checks the message with no mail server. If `OrderService` wrote `new SmtpNotifier()` inside, every test would try to send real email.

---

## Trick questions

**Q:** SOLID vs OOPs pillars?  
**A:** Pillars = language concepts. SOLID = design rules using those concepts.

**Practical example:** an interface is a *pillar* (abstraction). Using that interface so `Checkout` never changes when a coupon is added is a *SOLID* rule (open/closed).

**Q:** Which SOLID does Strategy pattern map to?  
**A:** Mostly **O** and **D**.

**Practical example:** the `Coupon` strategies above: new coupons are new classes (O), and `Checkout` depends on the `Coupon` interface, not on `FlatOff` (D).

**Q:** Can SRP conflict with performance?  
**A:** Sometimes more classes — still prefer clarity unless proven hotspot.

**Q:** Real example from Spring?  
**A:** Controllers depend on service interfaces; repos abstracted — DIP + SRP.

**Practical example:** `OrderController` handles HTTP only, `OrderService` holds business rules, and `OrderRepository extends JpaRepository<Order, Long>` handles the database (SRP). The service receives the repository through its constructor and depends on the interface, while Spring Data generates the implementation (DIP).

Next: [String interview](03-dsa-and-interview/oops/string-interview.md)
