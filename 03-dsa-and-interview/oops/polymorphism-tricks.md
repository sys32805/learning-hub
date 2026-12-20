# Polymorphism — tricks & traps

**Level:** TCS → FAANG-style Java rounds  
**Examples you can run:** [4. Runtime polymorphism](03-dsa-and-interview/oops/examples.md?id=_4-runtime-polymorphism-one-loop-many-notification-types), [5. Overloading vs overriding](03-dsa-and-interview/oops/examples.md?id=_5-overloading-vs-overriding-a-fare-calculator), with real output.

---

## Two types

| Type | How | When bound |
|------|-----|------------|
| Overloading | Same name, different params | Compile time |
| Overriding | Same signature in subclass | Runtime |

```java
class Calc {
  int add(int a, int b) { return a+b; }
  double add(double a, double b) { return a+b; } // overload
}
class Printer {
  void print() { System.out.println("base"); }
}
class ColorPrinter extends Printer {
  @Override void print() { System.out.println("color"); }
}
Printer p = new ColorPrinter();
p.print(); // color
```

**Practical example (searching products in a shopping app):** `search` is **overloaded** for the ways a user can search. Each payment method **overrides** `pay`.

```java
class ProductSearch {
  String search(String keyword)                 { return "by keyword: " + keyword; }
  String search(String keyword, int maxPrice)   { return "by keyword under " + maxPrice + ": " + keyword; }
  String search(long barcode)                   { return "by barcode: " + barcode; }
}

abstract class Payment { abstract String pay(long amount); }
class UpiPayment  extends Payment { String pay(long a) { return "UPI collect request for " + a; } }
class CardPayment extends Payment { String pay(long a) { return "3-D Secure OTP for " + a; } }

ProductSearch s = new ProductSearch();
s.search("shoes");             // by keyword: shoes             (compiler picked the 1-arg version)
s.search("shoes", 2000);       // by keyword under 2000: shoes
s.search(8901234567890L);      // by barcode: 8901234567890

Payment p = userPrefersUpi ? new UpiPayment() : new CardPayment();
p.pay(1499);                   // decided at run time by the real object
```

**Result:** the compiler chooses the `search` overload from the arguments. The JVM chooses the `pay` override from the object the user's choice created.

---

## Trick questions

**Q:** Is this overriding?

```java
class A { static void s(){ System.out.println("A"); } }
class B extends A { static void s(){ System.out.println("B"); } }
A ref = new B();
ref.s();
```

**A:** Prints `A`. Static = **method hiding**. Not polymorphism.

**Practical example:** `class Gst { static int percent() { return 18; } }` and `class FoodGst extends Gst { static int percent() { return 5; } }`. A billing method that receives `Gst g = new FoodGst()` and calls `g.percent()` charges 18 % on food. Make `percent()` an instance method, and the same call returns 5.

**Q:** Overload with `null`?

```java
void m(String s){}
void m(Object o){}
m(null); // which?
```

**A:** Calls `m(String)` — most specific match. If `m(Integer)` and `m(String)` both exist → **compile error** (ambiguous).

**Practical example:** `log(Object o)` and `log(String msg)` in a logger. `log(null)` goes to `log(String)`. If someone later adds `log(Exception e)`, every `log(null)` in the codebase stops compiling with "reference to log is ambiguous". Pass a typed value instead: `log((String) null)`.

**Q:** Can we override `private` / `final` / `static`?  
**A:** No.

**Practical example:** `class Order { private long tax() { return 18; } long total() { return 100 + tax(); } }` and a child `ExportOrder` that declares its own `private long tax() { return 0; }`. `new ExportOrder().total()` still returns 118, because `total()` calls the parent's private `tax()`. The child's method is a separate method, not an override.

**Q:** Overriding and exceptions?  
**A:** Child can throw fewer / narrower checked exceptions, not broader new checked ones.

**Practical example:** a `FileStorage` parent declares `void save(byte[] b) throws IOException`, and every caller catches `IOException`. A child `S3Storage` may throw `FileNotFoundException` (a narrower `IOException`) or nothing at all. If it could throw `SQLException`, callers that only catch `IOException` would miss it, so the compiler forbids it.

**Q:** `varargs` overloading trap?

```java
void m(int a){}
void m(int... a){}
m(5); // prefers exact int
```

**Practical example:** `notify(String user)` and `notify(String... users)`. `notify("asha")` calls the single-user version, and `notify("asha", "ravi")` calls the varargs one. Varargs is chosen last, only when nothing else fits.

**Q:** Runtime polymorphism needs?  
**A:** Inheritance + method overriding + parent reference to child object.

**Practical example:** `List<Payment> payments = List.of(new UpiPayment(), new CardPayment());` with `for (Payment p : payments) p.pay(100);` uses all three: the classes extend `Payment`, they override `pay`, and the loop variable is the parent type.

**Q:** Does operator overloading exist in Java?  
**A:** No (except `+` for String — language feature, not user-defined).

**Practical example:** with `BigDecimal` money you cannot write `price + tax`. You write `price.add(tax)`. Only `String` gets `+`: `"Total: " + 499` gives `"Total: 499"`.

---

## Product follow-up

**Q:** How does JVM do dynamic dispatch?  
**A:** Virtual method table (vtable) / invokevirtual — method chosen from actual object class.

**Practical example:** for `p.pay(1499)`, the compiler emits `invokevirtual Payment.pay`. At run time the JVM looks at the real object, finds `UpiPayment`'s table entry for `pay`, and calls that. If a call site only ever sees `UpiPayment`, the JIT inlines it, so the cost is close to a normal call.

Next: [Abstract vs Interface](03-dsa-and-interview/oops/abstract-vs-interface.md)
