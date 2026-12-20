# Class, Object, Constructor

**Level:** TCS → Mid product  
**Examples you can run:** [7. Constructors, this(), super() and initialisation order](03-dsa-and-interview/oops/examples.md?id=_7-constructors-this-super-and-initialisation-order), [12. Pass by value](03-dsa-and-interview/oops/examples.md?id=_12-pass-by-value-why-swap-does-not-work), with real output.

---

## Core

| Term | Meaning |
|------|---------|
| Class | Blueprint |
| Object | Instance in heap |
| Constructor | Initializes object; name = class; no return type |
| `new` | Allocates memory + calls constructor |

```java
class Student {
  String name;
  Student() { this.name = "unknown"; }           // default
  Student(String name) { this.name = name; }     // parameterized
  Student(Student s) { this.name = s.name; }     // copy-style
}
```

**Practical example (movie tickets):** `Ticket` is the class, the blueprint printed once. Every booking creates a new object with its own seat and its own movie, but all share the same methods.

```java
class Ticket {
  private final String movie;
  private final String seat;
  Ticket(String movie, String seat) {                      // constructor: a ticket is valid from birth
    if (seat == null || seat.isBlank()) throw new IllegalArgumentException("seat required");
    this.movie = movie;
    this.seat = seat;
  }
  String print() { return movie + " / seat " + seat; }
}

Ticket t1 = new Ticket("Jawan", "H12");   // object 1 on the heap
Ticket t2 = new Ticket("Jawan", "H13");   // object 2: same class, different state
t1.print();                               // Jawan / seat H12
t2.print();                               // Jawan / seat H13
new Ticket("Jawan", "");                  // IllegalArgumentException: seat required
```

**Result:** one class, many objects. Because the constructor checks the seat, a ticket without a seat can never exist, so no later code has to check for it.

---

## Constructor rules

1. If you write **any** constructor, Java does **not** add default no-arg.  
2. First line of subclass constructor: `super(...)` or `this(...)`.  
3. Constructor can be `private` (Singleton pattern).

**Practical example for rule 1 (JPA entity breaks):** A developer adds `Customer(String name)` to an entity. Hibernate loads rows by calling the no-argument constructor, which no longer exists, so it fails with `InstantiationException ... No default constructor for entity`. The fix is to add `protected Customer() {}` back.

**Practical example for rule 2 (constructor chaining in a pizza order):**

```java
class Pizza {
  final String size; final boolean extraCheese;
  Pizza()              { this("medium"); }                 // this(...) must be first
  Pizza(String size)   { this(size, false); }
  Pizza(String size, boolean cheese) { this.size = size; this.extraCheese = cheese; }   // one place sets fields
}
new Pizza().size;            // medium
new Pizza("large").size;     // large
```

**Practical example for rule 3:** `class Config { private Config() {} static final Config INSTANCE = new Config(); }` stops anyone from writing `new Config()`, so the whole app reads one configuration object.

---

## Trick questions

**Q:** Difference between constructor and method?  
**A:** Constructor: no return type, same name as class, called on creation. Method: has return type, any name, called explicitly.

**Practical example:** `new Order("O-1")` runs the constructor once, when the order is created, to set its id. `order.addItem("pizza")` is a method you call as many times as you need, at any time after creation.

**Q:** Can constructor be `final` / `static` / `abstract`?  
**A:** No.

**Why, in one line each:** constructors are not inherited, so `final` (no override) means nothing. They build an *object*, so `static` (no object) makes no sense. They must have a body to build the object, so `abstract` is impossible.

**Q:** Can we have return type in constructor?  
**A:** If you write `void Student(){}` it becomes a **method**, not constructor — classic trick.

**Practical example:**

```java
class Student {
  String name = "default";
  void Student() { name = "set by method"; }   // a METHOD named Student, not a constructor
}
new Student().name;   // "default": the method never ran
```

A bug like this means the setup code you thought runs on creation never runs.

**Q:** Why constructor cannot be inherited?  
**A:** Constructors initialize a specific class. Subclass needs its own; uses `super` to init parent part.

**Practical example:** `Vehicle(String regNo)` sets a registration number. `Truck` also needs a `loadCapacity`. If `Truck` inherited `Vehicle(String regNo)`, you could build a truck without a capacity. So `Truck(String regNo, int capacity) { super(regNo); this.capacity = capacity; }` must exist.

**Q:** Object created without `new`?  
**A:** Possible via deserialization, cloning, reflection, `String` literals (special) — product interview follow-up.

**Practical example:** when a REST controller receives JSON, Jackson creates your `OrderRequest` object by reflection, without your code ever writing `new OrderRequest(...)`. That is why such classes need a no-argument constructor, or a constructor marked for Jackson, or must be records.

**Q:** `this()` vs `super()` in constructor?  
**A:** Both must be first statement — **cannot use both** in same constructor.

**Practical example:** in the `Pizza` chain above, `Pizza()` calls `this("medium")`. The last constructor in the chain then calls `super()` (implicitly here). One constructor cannot do both, because both must be the first line. The chain still reaches the parent, once.

---

## Code trap

```java
class A {
  void A() { System.out.println("not constructor"); } // METHOD
  A() { System.out.println("constructor"); }
}
```

`new A()` prints only `constructor`. `new A().A()` prints `constructor` and then `not constructor`.

Next: [Inheritance tricks](03-dsa-and-interview/oops/inheritance-tricks.md)
