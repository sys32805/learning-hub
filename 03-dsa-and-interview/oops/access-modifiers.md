# Encapsulation & access modifiers

**Level:** TCS → Product  
**Examples you can run:** [1. Encapsulation](03-dsa-and-interview/oops/examples.md?id=_1-encapsulation-a-wallet-that-protects-its-balance), with real output.

---

## Access table

| Modifier | Class | Package | Subclass | World |
|----------|:-----:|:-------:|:--------:|:-----:|
| `private` | Y | N | N | N |
| default (package) | Y | Y | N* | N |
| `protected` | Y | Y | Y | N |
| `public` | Y | Y | Y | Y |

\*Subclass **outside package** cannot access default members.

```java
package a;
public class A {
  private int p;
  int d;          // default
  protected int r;
  public int u;
}
```

**Practical example (a payments module):** one package, `com.shop.payment`, with one public entry point and hidden helpers.

```java
package com.shop.payment;

public class PaymentService {                           // public: the only class other teams use
  private final GatewayClient client = new GatewayClient();   // private: detail of this class
  public String pay(long amount) {                      // public: the API promise
    return client.post(amount, RetryPolicy.attempts()); // helpers are package-private
  }
  protected String auditTag() { return "PAY"; }         // protected: a hook for subclasses
}

class GatewayClient {                                   // package-private: invisible outside the package
  String post(long amount, int attempts) { return "charged " + amount + " (max " + attempts + " tries)"; }
}

class RetryPolicy {                                     // package-private
  static int attempts() { return 3; }
}
```

From `com.shop.order`: `new PaymentService().pay(499)` works, but `new GatewayClient()` does not compile ("GatewayClient is not public in com.shop.payment").

**Result:** the payment team can rename `GatewayClient`, change the retry rule or replace the HTTP library, and no other team's code breaks, because no other team could use those classes.

---

## Encapsulation best practices

1. Fields `private`  
2. Expose via methods  
3. Validate in setters  
4. Prefer immutable where possible  

**Practical example (user profile):**

```java
class UserProfile {
  private String email;                                 // 1. private
  private final List<String> addresses = new ArrayList<>();

  String email() { return email; }                      // 2. exposed through a method
  void changeEmail(String e) {                          // 3. validated
    if (e == null || !e.contains("@")) throw new IllegalArgumentException("invalid email: " + e);
    email = e;
  }
  List<String> addresses() { return List.copyOf(addresses); }   // copy: caller cannot edit our list
  void addAddress(String a) { if (addresses.size() >= 5) throw new IllegalStateException("max 5 addresses"); addresses.add(a); }
}
```

`profile.changeEmail("asha")` throws `IllegalArgumentException: invalid email: asha`. `profile.addresses().add("x")` throws `UnsupportedOperationException`, so the "max 5 addresses" rule cannot be bypassed.

---

## Trick questions

**Q:** Can a class be `private`?  
**A:** Top-level class: only `public` or default. Nested class can be `private`.

**Practical example:** `public class OrderService { private static class PriceCache { ... } }`. `PriceCache` is a helper that only `OrderService` should ever use, so it is a private nested class. A top-level `private class PriceCache` would be useless (nobody could use it) and does not compile.

**Q:** Can `protected` be accessed without inheritance?  
**A:** Yes — same package can access `protected` members.

**Practical example:** `PaymentService.auditTag()` is `protected`. A test class `PaymentServiceTest` in the same package `com.shop.payment` can call it without extending anything. A class in `com.shop.order` cannot, unless it is a subclass.

**Q:** Difference `protected` vs default?  
**A:** `protected` = package + subclasses (even other packages). Default = package only.

**Practical example:** a library's `AbstractReport` has `protected String header()`, meant for your subclass in your own package to override. Its `int rowCount` with no modifier is for the library's own classes only. Your `SalesReport extends AbstractReport` can override `header()` but cannot read `rowCount`.

**Q:** Outer class access private of inner?  
**A:** Yes — nested classes can access each other’s privates.

**Practical example:** an `Order` class with a nested `Builder` sets `Order`'s private fields directly in `build()`, and `Order`'s private constructor is called from `Builder`. This is how the Builder pattern keeps `Order` impossible to create any other way.

**Q:** Is getter/setter always good encapsulation?  
**A:** Not if they blindly expose mutable internals (e.g. return live `List` reference). Return copies / unmodifiable views.

**Practical example:** `List<Item> getItems() { return items; }` on a cart. A coupon module does `cart.getItems().clear()` by mistake, and the cart empties without its `total` updating, so the user pays for an empty cart. Returning `List.copyOf(items)` makes that line throw instead.

**Q:** Package-private use case?  
**A:** Hide API inside module/package — clean layering (product design).

**Practical example:** see `GatewayClient` and `RetryPolicy` above: they cooperate inside the payment package and are invisible to the rest of the app.

Next: [static / final / this / super](03-dsa-and-interview/oops/static-final-this-super.md)
