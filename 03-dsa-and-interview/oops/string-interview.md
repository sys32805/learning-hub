# String interview (Java)

**Level:** TCS → Product (very frequent)  
**Examples you can run:** [13. String](03-dsa-and-interview/oops/examples.md?id=_13-string-equals-pool-and-stringbuilder), with real output.

---

## Pool & creation

```java
String a = "java";
String b = "java";
String c = new String("java");
System.out.println(a == b); // true (pool)
System.out.println(a == c); // false (heap object)
System.out.println(a.equals(c)); // true
```

- Literals → String Pool  
- `new String(...)` → new heap object (may also intern pool copy)  
- `intern()` → returns pool reference  

**Practical example (checking an order status from a request):**

```java
String status = request.getParameter("status");   // "PAID", but built from the HTTP request at run time
if (status == "PAID")      { /* never runs: different object from the literal */ }
if ("PAID".equals(status)) { /* runs: same text */ }
```

**Result:** the `==` check works in a unit test that passes the literal `"PAID"` (same pooled object) and fails in production, where the value comes from the request. Use `"PAID".equals(status)`: it also cannot throw `NullPointerException` when `status` is missing.

---

## Immutable & thread-safe

`String` is final + immutable → safe sharing, hashCode cache, security for URLs/paths.

**Practical example:**

```java
String city = "pune";
String upper = city.toUpperCase();
city;     // "pune"  (unchanged)
upper;    // "PUNE"  (a new object)

city.concat(" district");          // result thrown away: city is still "pune"
city = city.concat(" district");   // "pune district": reassign to keep the result
```

**Result:** every "change" creates a new string. That is why one `String` can be shared by many request threads, used as a `HashMap` key and passed to a security check without anyone being able to change it later.

---

## `String` vs `StringBuilder` vs `StringBuffer`

| | String | StringBuilder | StringBuffer |
|---|--------|---------------|--------------|
| Mutable | No | Yes | Yes |
| Thread-safe | Yes (immutable) | No | Yes (synchronized) |
| Speed | Slow for concat loops | Fastest | Slightly slower than Builder |

```java
// Bad in loop
String s = "";
for (int i=0;i<10000;i++) s += i;

// Good
StringBuilder sb = new StringBuilder();
for (int i=0;i<10000;i++) sb.append(i);
```

**Practical example (building an SMS for an order):**

```java
List<String> items = List.of("Paneer Tikka", "Butter Naan x2", "Lassi");
StringBuilder sms = new StringBuilder("Order #A12: ");
for (int i = 0; i < items.size(); i++) {
  sms.append(items.get(i));
  if (i < items.size() - 1) sms.append(", ");
}
sms.append(". ETA 30 min.");
sms.toString();   // Order #A12: Paneer Tikka, Butter Naan x2, Lassi. ETA 30 min.
// Simpler for this case: "Order #A12: " + String.join(", ", items) + ". ETA 30 min."
```

**Result:** in a loop, `StringBuilder` grows one buffer. On JDK 25.0.3, building a 50,000-line CSV took about 2.8 seconds with `+=` and about 7 milliseconds with `StringBuilder` ([WHY answer 11](03-dsa-and-interview/oops/why-answers.md?id=_11-why-stringbuilder-over-string-concat-in-loops)). Use `StringBuffer` only if several threads append to the same buffer, which is rare.

---

## Trick questions

**Q:** Why `String` is final?  
**A:** Prevent subclassing that could break immutability/security/pool assumptions.

**Practical example:** a file service checks `path.startsWith("/public/")` and then opens `path`. If a subclass of `String` could override `startsWith` to always return `true`, or change its text after the check, an attacker could read `/etc/passwd`. Because `String` is final, a `String` parameter is always the real JDK class.

**Q:** `String s = "a" + "b"` at compile time?  
**A:** Often constant-folded to `"ab"` by compiler.

**Practical example:** `"ab" == "a" + "b"` is `true` (both are the pooled literal), but with `String a = "a";`, `"ab" == a + "b"` is `false` (built at run time).

**Q:** `String s = a + b` with variables?  
**A:** Compiler uses `StringBuilder` (Java version dependent) under the hood.

**Practical example:** `String msg = "Hi " + name + ", your OTP is " + otp;` is fine in one line: since Java 9 the compiler emits an `invokedynamic` call that builds the string efficiently. Only `+=` inside a loop is the problem.

**Q:** `substring` memory leak (old Java)?  
**A:** Pre-Java 7u6, substring shared backing array — now copies.

**Practical example:** old code read a 10 MB log line and kept `line.substring(0, 8)` (the request id) in a cache. Before Java 7u6, each 8-character id kept the whole 10 MB array alive. Today `substring` copies the 8 characters, so the big line can be collected.

**Q:** `equals` vs `==` for String?  
**A:** Always prefer `equals` for content. `==` is reference (pool tricks confuse).

**Practical example:** see the order-status check above: `==` passes in tests and fails in production.

**Q:** How many objects: `String s = new String("abc");`?  
**A:** Often 2 — pool `"abc"` + new heap String (if `"abc"` not already pooled differently — classic answer: 1 or 2 depending on pool already having literal).

**Q:** `StringBuilder` equals?  
**A:** Does not override equals meaningfully for content like String — compare `toString()`.

**Practical example:** `new StringBuilder("otp").equals(new StringBuilder("otp"))` is `false`. A test that compares two builders always fails; compare `sb1.toString().equals(sb2.toString())`, or use `sb1.compareTo(sb2) == 0` (Java 11).

Next: [Object & memory](03-dsa-and-interview/oops/object-memory.md)
