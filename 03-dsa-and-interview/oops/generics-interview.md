# Generics (OOPs / Java interview)

**Level:** Product mid rounds (and strong service)  
**Examples you can run:** [15. Generics](03-dsa-and-interview/oops/examples.md?id=_15-generics-bounded-max-and-pecs-copy), with real output.

---

## Why generics?

Type safety at compile time; remove raw casts.

```java
List<String> list = new ArrayList<>();
list.add("a");
String s = list.get(0); // no cast
```

**Practical example (a list of coupon codes):**

```java
List raw = new ArrayList();               // before Java 5 style
raw.add("SAVE10");
raw.add(10);                              // a bug: accepted
String code = (String) raw.get(1);        // ClassCastException, in production, at the line that reads

List<String> codes = new ArrayList<>();
codes.add("SAVE10");
// codes.add(10);                         // compile error: the bug never ships
```

**Result:** generics move the error from "a customer saw a 500 error" to "the build failed on my laptop".

---

## Type parameters & bounds

```java
class Box<T> {
  private T value;
  void set(T v){ value = v; }
  T get(){ return value; }
}

class NumberBox<T extends Number> {
  double sum(T a, T b){ return a.doubleValue() + b.doubleValue(); }
}
```

**Practical example (one API response wrapper for every endpoint):**

```java
record ApiResponse<T>(boolean ok, T data, String error) {
  static <T> ApiResponse<T> success(T data) { return new ApiResponse<>(true, data, null); }
  static <T> ApiResponse<T> failure(String e) { return new ApiResponse<>(false, null, e); }
}

ApiResponse<Order>       r1 = ApiResponse.success(new Order("O-1"));
ApiResponse<List<String>> r2 = ApiResponse.success(List.of("Pune", "Delhi"));
ApiResponse<Order>       r3 = ApiResponse.failure("order not found");
Order o = r1.data();              // no cast: the compiler knows data() is an Order
```

**Practical example of a bound (cheapest item of any comparable type):**

```java
static <T extends Comparable<T>> T cheapest(List<T> prices) {
  T best = prices.get(0);
  for (T p : prices) if (p.compareTo(best) < 0) best = p;     // allowed because of the bound
  return best;
}
cheapest(List.of(499, 299, 799));                    // 299
cheapest(List.of(new BigDecimal("4.99"), new BigDecimal("2.50")));   // 2.50
```

**Result:** one class or method works for every type, and the compiler still checks each use. Without the bound, `compareTo` would not compile, because a plain `T` might be any object.

---

## Wildcards

| Form | Meaning | Typical use |
|------|---------|-------------|
| `?` | unknown | read Object-ish |
| `? extends T` | producer | get values as T |
| `? super T` | consumer | put values of T |

**PECS:** Producer Extends, Consumer Super.

```java
void copy(List<? extends Number> src, List<? super Number> dest) {
  for (Number n : src) dest.add(n);
}
```

**Practical example (summing amounts, and collecting audit events):**

```java
static double total(List<? extends Number> amounts) {       // producer: we only READ numbers
  double sum = 0;
  for (Number n : amounts) sum += n.doubleValue();
  return sum;
}
total(List.of(100, 250));          // works with List<Integer>: 350.0
total(List.of(99.5, 0.5));         // works with List<Double>:  100.0

static void addDefaultEvents(List<? super String> sink) {   // consumer: we only WRITE strings
  sink.add("login");
  sink.add("logout");
}
List<Object> auditLog = new ArrayList<>();
addDefaultEvents(auditLog);        // works with List<Object>: [login, logout]
```

**Result:** with `List<Number>` as the parameter, `total(List.of(100, 250))` would not compile, because a `List<Integer>` is not a `List<Number>`. The wildcard makes the method accept every list it can safely read from.

---

## Type erasure

Generics erased at runtime → `List<String>` and `List<Integer>` same raw type at JVM.

**Tricks from erasure:**
- Cannot `new T()`
- Cannot create generic array easily
- Cannot overload `void m(List<String>)` and `void m(List<Integer>)`
- `instanceof List<String>` illegal — use `List<?>`  

**Practical example (reading a JSON list with Jackson):**

```java
List<Order> wrong = mapper.readValue(json, List.class);
wrong.get(0).id();                 // ClassCastException: LinkedHashMap cannot be cast to Order

List<Order> right = mapper.readValue(json, new TypeReference<List<Order>>() {});
right.get(0).id();                 // works
```

**Result:** because of erasure, `List.class` tells Jackson nothing about `Order`, so it builds maps. The anonymous `TypeReference` subclass keeps `List<Order>` in its class signature, which survives erasure. Spring's `ParameterizedTypeReference` solves the same problem for `RestTemplate` and `WebClient`.

---

## Trick questions

**Q:** Raw type `List` vs `List<?>`?  
**A:** Raw disables checks (legacy). `List<?>` is unknown type — safer unknown.

**Practical example:** `void printAll(List<?> items)` can print any list, and `items.add("x")` does not compile, so the method cannot corrupt the caller's `List<Order>`. With a raw `List items`, `items.add("x")` compiles, and the caller's `List<Order>` now holds a `String` that fails later.

**Q:** Can generic method be static?  
**A:** Yes — declare its own type param: `static <T> void swap(T[] a, int i, int j)`.

**Practical example:** `static <T> List<List<T>> pages(List<T> all, int size)` splits any list into pages for a "load more" screen: `pages(orders, 20)` gives pages of orders, `pages(products, 20)` pages of products.

**Q:** Covariance of arrays vs generics?  
**A:** Arrays covariant (`Object[] o = new String[]`) → can fail at runtime. Generics invariant (`List<Object> ≠ List<String>`).

**Practical example:** `Object[] slots = new String[3]; slots[0] = 42;` compiles and throws `ArrayStoreException` at run time. `List<Object> l = new ArrayList<String>();` does not compile at all, so the same bug cannot happen with generic lists.

**Q:** Bounded wildcard vs bounded type param?  
**A:** Use type param when you need to name/relate the type across signature; wildcard when flexible in/out only.

**Practical example:** `<T extends Comparable<T>> T cheapest(List<T> prices)` needs `T`, because the return type must be the same type as the elements. `double total(List<? extends Number> amounts)` only reads, and returns a `double`, so a wildcard is enough.

**Q:** Bridge methods?  
**A:** Compiler-generated for polymorphism with erased generics (advanced).

**Practical example:** `class Price implements Comparable<Price> { public int compareTo(Price o) {...} }`. After erasure `Comparable` has `compareTo(Object)`, so the compiler adds a hidden `compareTo(Object o) { return compareTo((Price) o); }` to `Price`. That is why `Collections.sort(prices)` can call your method.

Next: [Exceptions tricks](03-dsa-and-interview/oops/exceptions-tricks.md)
