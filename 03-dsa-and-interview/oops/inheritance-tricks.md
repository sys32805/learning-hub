# Inheritance — tricks & traps

**Level:** Service → Product  
**Examples you can run:** [3. Inheritance](03-dsa-and-interview/oops/examples.md?id=_3-inheritance-savings-and-current-accounts), [10. Composition vs inheritance](03-dsa-and-interview/oops/examples.md?id=_10-composition-vs-inheritance-the-counting-set-bug), with real output.

---

## Rules in Java

- Single class inheritance (`extends`)  
- Multiple interface inheritance (`implements`)  
- Everything except constructors is eligible for inheritance (with access rules)  
- `private` members are not inherited (not visible in child)  
- `final` class cannot be extended; `final` method cannot be overridden  

```java
class Parent {
  int x = 10;
  void show() { System.out.println("P"); }
}
class Child extends Parent {
  int x = 20;
  @Override void show() { System.out.println("C"); }
}
```

**Practical example (vehicles in a fleet app):** All vehicles have a registration number and a `service()` routine. A truck also checks its load.

```java
class Vehicle {
  private final String regNo;                         // private: child cannot touch it directly
  Vehicle(String regNo) { this.regNo = regNo; }
  String regNo() { return regNo; }
  String service() { return regNo + ": oil, brakes"; }
  final String insuranceId() { return "INS-" + regNo; }   // final: every vehicle uses the same rule
}

class Truck extends Vehicle implements Trackable {     // one class parent, many interfaces
  Truck(String regNo) { super(regNo); }
  @Override String service() { return super.service() + ", axle load test"; }   // extend, not copy
  public String location() { return "GPS of " + regNo(); }
}
interface Trackable { String location(); }

Vehicle v = new Truck("MH12AB1234");
v.service();       // MH12AB1234: oil, brakes, axle load test
v.insuranceId();   // INS-MH12AB1234
// Truck cannot override insuranceId(): it is final
```

**Result:** shared code lives once in `Vehicle`. `Truck` adds only what is different, reuses the parent's part with `super.service()`, and cannot change the `final` insurance rule.

---

## Trick questions

**Q:** Output?

```java
Parent p = new Child();
System.out.println(p.x);
p.show();
```

**A:** `10` then `C`.  
**Why:** Fields are resolved by **reference type** (Parent). Methods (instance) by **object type** (Child). Huge product-company trap.

**Practical example (where this bites):** a parent `Product` has `String category = "general"` and a child `Medicine` declares its own `String category = "pharma"`. Reporting code that holds a `Product` reference reads `p.category` and files every medicine under "general". If the code calls `p.category()` (an overridden getter), it gets "pharma". Lesson: never redeclare a parent's field in a child; override a method instead.

**Q:** Can child access parent `private` field?  
**A:** Not directly. Use getters or `protected`.

**Practical example:** in `Vehicle` above, `Truck` uses `regNo()` because `regNo` is private. This keeps the rule "a registration number never changes" inside `Vehicle`, even though children exist.

**Q:** Covariance of return type?

```java
class P { Object m(){ return null; } }
class C extends P { @Override String m(){ return "hi"; } } // OK
```

**A:** Allowed — covariant return types.

**Practical example:** `class Shape { Shape copy() {...} }` and `class Circle extends Shape { @Override Circle copy() {...} }`. Code that holds a `Circle` can write `Circle c2 = circle.copy();` with no cast, and code that holds a `Shape` still gets a `Shape`.

**Q:** Narrowing access while overriding?  
**A:** Illegal. Child cannot make method more private (`public` → `protected` fails).

**Practical example:** a payment library calls `gateway.refund()` on any `Gateway`, because the parent made it `public`. If a child could make `refund()` private, the library's call would be legal at compile time and impossible at run time. Java rejects the override at compile time instead.

**Q:** Diamond problem with default methods?

```java
interface A { default void hi(){ System.out.println("A"); } }
interface B { default void hi(){ System.out.println("B"); } }
class C implements A,B {
  public void hi(){ A.super.hi(); } // must resolve
}
```

**Practical example:** `interface Printable { default String export() { return "PDF"; } }` and `interface Shareable { default String export() { return "link"; } }`. A `Report implements Printable, Shareable` does not compile until it says which one it wants, for example `return Printable.super.export() + " + " + Shareable.super.export();`.

**Q:** `super` vs inheritance of fields?  
**A:** `super.x` accesses parent field when child hides it.

**Q:** Fragile base class problem?  
**A:** Changes in parent unexpectedly break children — reason to prefer composition.

**Practical example:** a team extends a library's `HashSet` to count added items, overriding `add` and `addAll`. Because `HashSet.addAll` calls `add` internally, adding 3 items counts 6. If a library update changed that internal call, the count would silently change again. The [counting-set example](03-dsa-and-interview/oops/examples.md?id=_10-composition-vs-inheritance-the-counting-set-bug) shows the real output.

---

## Interview one-liner

> Inheritance is for true IS-A with stable contracts; method dispatch is polymorphic, field access is not.

Next: [Polymorphism tricks](03-dsa-and-interview/oops/polymorphism-tricks.md)
