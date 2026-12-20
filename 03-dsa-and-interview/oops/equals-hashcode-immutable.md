# equals, hashCode & Immutable classes

**Level:** Product companies ask deeply  
**Examples you can run:** [11. equals and hashCode](03-dsa-and-interview/oops/examples.md?id=_11-equals-and-hashcode-duplicate-users-in-a-hashset), [8. final and immutability](03-dsa-and-interview/oops/examples.md?id=_8-final-and-immutability), with real output.

---

## Contract

1. If `a.equals(b)` → `a.hashCode() == b.hashCode()`  
2. Consistent while object doesn’t change fields used in equals  
3. Reflexive, symmetric, transitive, null-safe  

```java
final class UserId {
  private final String value;
  UserId(String value){ this.value = value; }

  @Override public boolean equals(Object o){
    if (this == o) return true;
    if (!(o instanceof UserId)) return false;
    return value.equals(((UserId)o).value);
  }
  @Override public int hashCode(){ return value.hashCode(); }
}
```

**Practical example (cart that merges the same product):** when a user adds the same product twice, the cart should show quantity 2, not two rows. The cart is a `Map<ProductId, Integer>`.

```java
final class ProductId {
  private final String sku;
  ProductId(String sku) { this.sku = sku; }
  @Override public boolean equals(Object o) { return o instanceof ProductId p && p.sku.equals(sku); }
  @Override public int hashCode() { return sku.hashCode(); }
  @Override public String toString() { return sku; }
}

Map<ProductId, Integer> cart = new HashMap<>();
cart.merge(new ProductId("SHOE-42"), 1, Integer::sum);   // product page creates a new ProductId object
cart.merge(new ProductId("SHOE-42"), 1, Integer::sum);   // "add again" creates another one
cart;                                                    // {SHOE-42=2}
```

**Result:** two different objects with the same SKU are treated as one key, so the quantity becomes 2. Delete `hashCode()` and the cart shows `SHOE-42` twice with quantity 1 each, because the two objects land in different buckets.

---

## Why both together?

`HashMap` / `HashSet` use `hashCode` to find bucket, then `equals` to find entry. Break contract → lost keys / duplicates.

**Practical example (a library shelf):** `hashCode` is the shelf number and `equals` is reading the title on the spine. If two copies of the same book get different shelf numbers, a search on one shelf never finds the other copy, however good your title check is.

---

## `==` vs `equals`

| | `==` | `equals` |
|---|------|----------|
| Objects | reference equality | logical equality (if overridden) |
| Primitives | value | N/A |

**Practical example (login check):**

```java
String typed = new String("secret123");        // what the user typed, read from the request
String stored = "secret123";
typed == stored;           // false: two different String objects
typed.equals(stored);      // true: same text

Integer a = 127, b = 127;  a == b;   // true  (small values are cached)
Integer c = 128, d = 128;  c == d;   // false (outside the cache: two objects)
c.equals(d);               // true
```

**Result:** a login check written with `==` rejects a correct password, and an order-quantity check written with `Integer ==` passes for 127 and fails for 128. Always use `equals` for objects.

---

## Immutable class checklist

1. `final` class  
2. `private final` fields  
3. No setters  
4. Defensive copy of mutable inputs/outputs  
5. Prefer deep immutability  

```java
public final class Money {
  private final String currency;
  private final long paise;
  public Money(String currency, long paise) {
    this.currency = currency;
    this.paise = paise;
  }
  public String getCurrency(){ return currency; }
  public long getPaise(){ return paise; }
}
```

**Practical example (a booking that nobody can change after confirmation):**

```java
public final class Booking {                                  // 1. final class
  private final String pnr;                                   // 2. private final fields
  private final List<String> passengers;
  private final LocalDate travelDate;                         //    LocalDate is already immutable

  public Booking(String pnr, List<String> passengers, LocalDate date) {
    this.pnr = pnr;
    this.passengers = List.copyOf(passengers);                // 4. copy in
    this.travelDate = date;
  }
  public List<String> passengers() { return passengers; }     // safe: already unmodifiable
  public Booking withDate(LocalDate d) { return new Booking(pnr, passengers, d); }   // 3. no setter: return a new object
}

List<String> names = new ArrayList<>(List.of("Asha"));
Booking b = new Booking("PNR1", names, LocalDate.of(2026, 12, 25));
names.add("Intruder");
b.passengers();                 // [Asha]  (the caller's later change does not leak in)
Booking moved = b.withDate(LocalDate.of(2026, 12, 26));   // b still has the 25th
```

**Result:** the booking that was confirmed and emailed can never change. A date change is a new `Booking` object, which is also what an audit trail needs.

---

## Trick questions

**Q:** Why `String` is immutable?  
**A:** Security, string pool caching, thread-safety, hashCode caching.

**Practical example:** a `HashMap<String, Session>` keyed by session id. If someone could change the text of a key string after it was stored, its hash would change and the session would become unreachable. With immutable strings, the key always stays in its bucket.

**Q:** Can immutable class have mutable field?  
**A:** Only if never exposed / always copied — otherwise not truly immutable.

**Practical example:** `final class Invoice { private final Date issuedOn; Date issuedOn() { return issuedOn; } }`. A caller runs `invoice.issuedOn().setTime(0)` and the invoice date becomes 1 January 1970. Return `new Date(issuedOn.getTime())`, or better, use `LocalDate`, which is immutable.

**Q:** `hashCode` always unique?  
**A:** No — collisions allowed. Equality requires equals.

**Practical example:** `"Aa".hashCode()` and `"BB".hashCode()` are both 2112. A `HashMap` with both keys stores both in the same bucket and uses `equals` to tell them apart, so both lookups still work. Collisions only cost speed.

**Q:** Override only `equals`?  
**A:** Broken for hash-based collections — always override both.

**Practical example:** see the cart above: without `hashCode`, the same product appears as two separate rows.

**Q:** `record` in modern Java?  
**A:** Auto equals/hashCode/toString — immutable-style data carriers (Java 16+).

**Practical example:** `record ProductId(String sku) {}` replaces the whole `ProductId` class above, with correct `equals`, `hashCode` and `toString` (`ProductId[sku=SHOE-42]`). If a record holds a `List`, copy it in a compact constructor: `record Order(List<String> items) { Order { items = List.copyOf(items); } }`.

Next: [Composition vs inheritance](03-dsa-and-interview/oops/composition-vs-inheritance.md)
