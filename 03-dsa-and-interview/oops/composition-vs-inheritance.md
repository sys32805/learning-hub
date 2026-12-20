# Composition vs Inheritance

**Level:** Strong signal for product interviews  
**Examples you can run:** [10. Composition vs inheritance](03-dsa-and-interview/oops/examples.md?id=_10-composition-vs-inheritance-the-counting-set-bug), with real output.

---

## Definitions

| | Inheritance | Composition |
|---|-------------|-------------|
| Relation | IS-A | HAS-A |
| Coupling | Tight | Loose |
| Runtime change | Hard | Easy (swap parts) |
| Reuse | Via hierarchy | Via delegation |

```java
// Bad IS-A stretch
class Stack extends ArrayList<Integer> {} // exposes unwanted List methods

// Better HAS-A
class Stack {
  private final Deque<Integer> data = new ArrayDeque<>();
  void push(int x){ data.push(x); }
  int pop(){ return data.pop(); }
}
```

```java
class Engine { void start(){ System.out.println("vroom"); } }
class Car {
  private final Engine engine = new Engine();
  void start(){ engine.start(); }
}
```

**Practical example (a food delivery order that changes parts at run time):** an order *has* a payment method and a delivery partner, and both can change after the order is created.

```java
interface PaymentMethod   { String pay(long amount); }
interface DeliveryPartner { String assign(String address); }

class Upi  implements PaymentMethod   { public String pay(long a) { return "UPI " + a; } }
class Cod  implements PaymentMethod   { public String pay(long a) { return "cash on delivery " + a; } }
class Dunzo implements DeliveryPartner { public String assign(String ad) { return "Dunzo rider to " + ad; } }
class InHouse implements DeliveryPartner { public String assign(String ad) { return "own rider to " + ad; } }

class FoodOrder {
  private PaymentMethod payment;                 // HAS-A, can be swapped
  private DeliveryPartner delivery;              // HAS-A, can be swapped
  FoodOrder(PaymentMethod p, DeliveryPartner d) { payment = p; delivery = d; }
  void switchPayment(PaymentMethod p) { payment = p; }
  String place(long amount, String address) { return payment.pay(amount) + " | " + delivery.assign(address); }
}

FoodOrder o = new FoodOrder(new Upi(), new Dunzo());
o.place(450, "Baner");            // UPI 450 | Dunzo rider to Baner
o.switchPayment(new Cod());       // the UPI app failed, user picks cash
o.place(450, "Baner");            // cash on delivery 450 | Dunzo rider to Baner
```

**Result:** with inheritance you would need `UpiDunzoOrder`, `CodDunzoOrder`, `UpiInHouseOrder`, `CodInHouseOrder` (2 × 2 classes, and 3 × 3 with one more option each), and an order could never switch payment after it was created. Composition needs one `FoodOrder` and swaps parts.

---

## When inheritance is OK

- True IS-A  
- Parent is stable  
- Need runtime polymorphism on that hierarchy  
- Liskov Substitution holds  

**Practical example:** Spring's `OncePerRequestFilter` is designed to be extended: you write `class AuthFilter extends OncePerRequestFilter` and fill in `doFilterInternal`. The parent is stable, documented for subclassing, and your filter truly *is a* filter. Inheritance is the right tool there.

---

## Trick / senior questions

**Q:** Prefer composition over inheritance — why?  
**A:** Less coupling, easier testing, avoid fragile base class, reuse without exposing parent API.

**Practical example:** `FoodOrder` above is tested with a fake `PaymentMethod` that returns `"paid"`, with no real UPI call. A `class FoodOrder extends RazorpayClient` could only be tested by calling Razorpay, and would expose every Razorpay method to callers.

**Q:** Liskov violation example?  
**A:** `Square extends Rectangle` where `setWidth` changes height — breaks Rectangle users.

**Practical example:** a layout function sets a banner to width 5 and height 4 and expects area 20. Given a `Square`, the second setter changes both sides, so the area is 16 and the banner is cut. The [SOLID example](03-dsa-and-interview/oops/examples.md?id=_17-solid-open-closed-dependency-inversion-and-liskov) shows the real output.

**Q:** Delegation vs inheritance?  
**A:** Delegation = composition calling wrapped object’s methods.

**Practical example:** `class LoggingPaymentMethod implements PaymentMethod { private final PaymentMethod inner; public String pay(long a) { log("paying " + a); return inner.pay(a); } }` adds logging to *any* payment method by delegating to it. You can wrap `Upi` or `Cod` without subclassing either.

**Q:** Can composition achieve polymorphism?  
**A:** Yes — depend on interface, inject implementations (Strategy).

**Practical example:** `o.place(...)` above behaves differently with `Upi` and `Cod` although `FoodOrder` never changed: the polymorphism comes from the `PaymentMethod` interface it holds, not from inheriting anything.

Next: [SOLID](03-dsa-and-interview/oops/solid.md)
