# Object class & JVM memory (OOPs lens)

**Level:** Mid → Product  
**Examples you can run:** [12. Pass by value](03-dsa-and-interview/oops/examples.md?id=_12-pass-by-value-why-swap-does-not-work), with real output.

---

## Important `Object` methods

| Method | Use |
|--------|-----|
| `equals` | Logical equality |
| `hashCode` | Hash collections |
| `toString` | Debug / logging |
| `clone` | Shallow copy (fragile — prefer copy ctor) |
| `getClass` | Runtime type |
| `wait` / `notify` / `notifyAll` | Thread coordination |
| `finalize` | Deprecated — don’t use |

**Practical example (`toString` in logs):**

```java
class Order { String id = "O-7"; long amount = 499; }
System.out.println(new Order());           // Order@1b6d3586  (class name + hash: useless in a log)

class Order2 {
  String id = "O-7"; long amount = 499;
  @Override public String toString() { return "Order2[id=" + id + ", amount=" + amount + "]"; }
}
System.out.println(new Order2());          // Order2[id=O-7, amount=499]
```

**Result:** when a payment fails at 2 a.m., a log line `Order2[id=O-7, amount=499]` tells you which order failed. Do not put passwords or card numbers in `toString`, because logs keep them. A `record` writes a `toString` like this for you.

---

## Memory areas (interview sketch)

| Area | Stores |
|------|--------|
| Heap | Objects, arrays |
| Stack | Frames, local primitives, references |
| Metaspace | Class metadata |
| String Pool | Interned strings (on heap) |

```java
void demo() {
  int x = 10;           // stack
  Student s = new Student(); // s on stack, object on heap
}
```

**Practical example (placing an order):**

```java
Order placeOrder(int itemId) {             // a new stack frame for this call
  int qty = 2;                             // stack: a primitive local
  Order o = new Order(itemId, qty);        // stack: the reference 'o'. heap: the Order object
  orderRepository.save(o);                 // the repository keeps a reference, so the object lives on
  return o;
}                                          // frame removed: 'qty' and 'o' are gone, the Order object stays
```

**Result:** locals disappear when the method returns, and no garbage collector is involved. Objects stay on the heap while something still refers to them (here the repository's cache or the caller). The `Order` class's code and method table live in Metaspace, once, no matter how many orders exist.

---

## Pass by value

Java is **pass-by-value**:
- Primitives: copy of value  
- Objects: copy of **reference** (not the object)  

```java
void change(Student s){ s.name = "X"; }      // visible
void rebind(Student s){ s = new Student(); } // caller's ref unchanged
```

**Practical example (applying a discount):**

```java
void applyDiscount(Cart cart) { cart.total = cart.total - 100; }   // changes the caller's cart
void resetCart(Cart cart)     { cart = new Cart(); }               // only changes the local copy
void addTax(long total)       { total = total + 18; }              // only changes the local copy

Cart c = new Cart(); c.total = 1000;
applyDiscount(c);  c.total;   // 900
resetCart(c);      c.total;   // 900 (still the same cart)
long t = 1000; addTax(t); t;  // 1000
```

**Result:** a method can change the object you pass, but it cannot replace your variable. To "return" a new value, return it: `t = withTax(t);`.

---

## Trick questions

**Q:** Where are static variables stored?  
**A:** With class data (historically Method Area / Metaspace-related; say “class-level on heap/metaspace” carefully — interviewer wants: not per-instance).

**Practical example:** `static Map<String, Session> SESSIONS = new HashMap<>();` in a login class. The map object is on the heap and is reachable through the class for as long as the class is loaded. That is why a static cache that never removes entries is the most common Java memory leak.

**Q:** StackOverflowError vs OutOfMemoryError?  
**A:** Stack = deep recursion / large frames. OOM = heap (or metaspace) exhausted.

**Practical example:** a category tree where "Electronics" is accidentally its own parent, and a recursive `path(category)` calls itself forever: `StackOverflowError` on that one thread. A service that caches every product image in a static `HashMap` and never evicts: `OutOfMemoryError: Java heap space`, which affects every thread.

**Q:** Shallow vs deep clone?  
**A:** Shallow copies refs; nested objects shared. Deep copies graph.

**Practical example:** "repeat last order" copies an `Order` shallowly, so the new order shares the old order's `List<Item>`. The user removes an item from the new order, and the old order in their history loses it too. A deep copy (`new ArrayList<>(old.items())`, and new `Item` objects if items are mutable) keeps them separate.

**Q:** Why avoid `clone()`?  
**A:** Broken contract, protected, shallow by default — prefer factory / copy constructor.

**Practical example:** `Order copy = new Order(original);` with a copy constructor that does `this.items = new ArrayList<>(original.items);` is explicit, runs your validation, and works with `final` fields. `original.clone()` needs `Cloneable`, a cast, a checked `CloneNotSupportedException`, and still shares `items`.

**Q:** Does `new` always allocate?  
**A:** Yes for normal objects; escape analysis may stack-allocate/scalar-replace in JIT (advanced).

**Practical example:** `long sum(List<Order> os) { Money total = new Money(0); for (...) total = total.plus(o.price()); return total.paise(); }`. The `Money` objects never leave the method, so the JIT can keep their values in registers and allocate nothing on the heap.

Next: [Inner classes & enums](03-dsa-and-interview/oops/inner-classes-enums.md)
