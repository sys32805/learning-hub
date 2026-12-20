# Abstract class vs Interface

**Level:** Asked in almost every Java interview  
**Examples you can run:** [9. Abstract class vs interface](03-dsa-and-interview/oops/examples.md?id=_9-abstract-class-vs-interface), [2. Abstraction](03-dsa-and-interview/oops/examples.md?id=_2-abstraction-checkout-that-does-not-know-the-vendor), with real output.

---

## Comparison

| Point | Abstract class | Interface |
|-------|----------------|-----------|
| Inheritance | One `extends` | Many `implements` |
| Fields | Instance fields OK | `public static final` |
| Constructor | Yes | No |
| Methods | Abstract + concrete | Abstract + `default`/`static`/`private` (Java 8/9+) |
| Access | Can be protected etc. | Methods public (default methods public) |
| Use | Shared base + state | Capability / contract |

```java
abstract class Shape {
  abstract double area();
  void print() { System.out.println(area()); }
}
interface Drawable { void draw(); }
class Circle extends Shape implements Drawable {
  double r;
  double area(){ return Math.PI*r*r; }
  public void draw(){ System.out.println("circle"); }
}
```

**Practical example (bank statement exports):** Every statement export follows the same steps: load transactions, format them, add a footer with the export count. Only the format differs (PDF or CSV). Some exports can also be emailed or password-protected.

```java
abstract class StatementExport {                          // abstract class: shared state + fixed steps
  private int exportCount = 0;                            // instance field: an interface cannot have this
  protected final String accountNo;
  protected StatementExport(String accountNo) { this.accountNo = accountNo; }   // constructor

  public final String export() {                          // the steps every format must follow
    exportCount++;
    return format() + " | export #" + exportCount;
  }
  protected abstract String format();                     // the one step that differs
}

interface Emailable  { default String emailTo(String to) { return "emailed to " + to; } }
interface Protected  { String password(); }

class PdfExport extends StatementExport implements Emailable, Protected {
  PdfExport(String acc) { super(acc); }
  protected String format() { return "PDF for " + accountNo; }
  public String password() { return accountNo.substring(accountNo.length() - 4); }
}
class CsvExport extends StatementExport {
  CsvExport(String acc) { super(acc); }
  protected String format() { return "CSV for " + accountNo; }
}

PdfExport pdf = new PdfExport("SB00012345");
pdf.export();               // PDF for SB00012345 | export #1
pdf.export();               // PDF for SB00012345 | export #2
pdf.emailTo("me@mail.com"); // emailed to me@mail.com
pdf.password();             // 2345
new CsvExport("SB00012345").export();   // CSV for SB00012345 | export #1
```

**Result:** the abstract class holds what every export *is* (an account number, a counter, the fixed steps). The interfaces describe what some exports *can do* (be emailed, be password-protected), and a class can pick several of them.

---

## When to choose (product answer)

- Need **state + partial implementation + IS-A** → abstract class  
- Need **multiple behaviors / API contract** → interface  
- Prefer **interface + composition** for flexibility  

**Practical example of the decision:** a ride app has `interface PricingRule { long price(Ride r); }` so surge, night and airport pricing are separate small classes that can be combined. It also has `abstract class BaseHttpClient` that holds the base URL, timeout and retry counter shared by every partner API client. Interface for "a rule that prices a ride" (many unrelated implementations). Abstract class for "an HTTP client with shared settings" (one family, shared state).

---

## Trick questions

**Q:** Can abstract class have constructor?  
**A:** Yes — called via `super()` when subclass is created. Cannot `new AbstractClass()`.

**Practical example:** `StatementExport(String accountNo)` above makes every export require an account number. `new PdfExport("SB00012345")` runs `super(acc)` first. `new StatementExport("SB1")` does not compile.

**Q:** Can we create object of abstract class?  
**A:** No directly. Possible anonymous subclass: `new Shape(){ double area(){return 0;} }`.

**Practical example:** in a unit test you need a quick export that returns fixed text: `StatementExport fake = new StatementExport("T1") { protected String format() { return "TEST"; } };` and then `fake.export()` returns `TEST | export #1`. The object is of an anonymous subclass, not of the abstract class itself.

**Q:** Interface with no methods?  
**A:** Marker interface (`Serializable`, `Cloneable`).

**Practical example:** `ObjectOutputStream` checks `instanceof Serializable` before writing an object to a file or session store. A `Session implements Serializable` is written; a `Cart` without it fails with `NotSerializableException`.

**Q:** Functional interface?  
**A:** Exactly one abstract method — usable with lambdas (`Runnable`, `Comparator`).

**Practical example:** `interface DeliveryFee { long fee(long cart); }` has one abstract method, so a rule can be a lambda: `DeliveryFee standard = cart -> cart >= 500 ? 0 : 30;` and `standard.fee(400)` returns 30.

**Q:** `default` method conflict?  
**A:** Implementing class must override and choose (`A.super.m()`).

**Practical example:** `Emailable` and `Shareable` both have `default String send()`. A `Report implements Emailable, Shareable` must override `send()` and can call `Emailable.super.send()`. Without the override it does not compile.

**Q:** Can interface extend class?  
**A:** No. Interface extends interfaces; class implements interfaces.

**Q:** Abstract method in non-abstract class?  
**A:** Compile error — class must be abstract.

**Q:** Why interfaces after Java 8 still useful if they have method bodies?  
**A:** Multiple inheritance of type + evolution of APIs without breaking implementors (`default`).

**Practical example:** Java 8 added `forEach` and `stream()` to `Collection`. Without `default` methods, every custom collection class in every company's code would have stopped compiling. With a default body, they kept working and got the new methods for free. Your own published interface can grow the same way: add `default String currency() { return "INR"; }` to `PaymentGateway` without breaking existing gateways.

Next: [Access modifiers](03-dsa-and-interview/oops/access-modifiers.md)
