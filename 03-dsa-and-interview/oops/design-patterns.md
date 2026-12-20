# Design patterns (OOPs interview set)

**Level:** Product / mid-senior (know 6–8 well)  
**Examples you can run:** [18. Design patterns](03-dsa-and-interview/oops/examples.md?id=_18-design-patterns-singleton-builder-factory-strategy), with real output.

Every pattern below has a practical example: the problem it solves in a real app, and a short sketch.

---

## Creational

### Singleton
One instance globally.

```java
enum Db { INSTANCE;
  public void query(){}
}
```

**Tricks:** Double-checked locking needs `volatile`; enum safest; reflection/`clone` can break lazy singletons.

**Practical example (one app-wide clock for tests):** every service reads the current time through one object, so a test can freeze time.

```java
enum AppClock {
  INSTANCE;
  private volatile Clock clock = Clock.systemDefaultZone();
  Instant now() { return clock.instant(); }
  void fixAt(Instant t) { clock = Clock.fixed(t, ZoneOffset.UTC); }   // used by tests
}
AppClock.INSTANCE.now();
```

In a Spring app, prefer a `@Bean Clock clock()` injected into services: one instance per container, and a test can pass `Clock.fixed(...)` through the constructor.

### Factory / Abstract Factory
Hide creation logic — return interface type.

**Practical example (payment gateway by country):**

```java
interface PaymentGateway { String charge(long amount); }
class Razorpay implements PaymentGateway { public String charge(long a) { return "razorpay " + a; } }
class Stripe   implements PaymentGateway { public String charge(long a) { return "stripe " + a; } }

class GatewayFactory {
  static PaymentGateway forCountry(String country) {           // Factory Method
    return switch (country) {
      case "IN" -> new Razorpay();
      case "US", "UK" -> new Stripe();
      default -> throw new IllegalArgumentException("no gateway for " + country);
    };
  }
}
GatewayFactory.forCountry("IN").charge(499);   // razorpay 499
```

Callers never write `new Razorpay()`, so adding a gateway for a new country changes only the factory. An **Abstract Factory** creates a *family* of matching objects, for example a `CountryKit` with `gateway()`, `taxCalculator()` and `invoiceFormat()`, so Indian GST rules are never mixed with a US gateway.

### Builder
For many constructor params (Lombok `@Builder` / custom).

**Practical example (an HTTP request with many optional parts):**

```java
HttpRequest req = HttpRequest.newBuilder()                       // JDK 11 java.net.http
    .uri(URI.create("https://api.example.com/orders"))
    .timeout(Duration.ofSeconds(5))
    .header("Authorization", "Bearer " + token)
    .POST(HttpRequest.BodyPublishers.ofString("{\"item\":\"pizza\"}"))
    .build();
```

Compare `new HttpRequest(uri, 5, null, null, "Bearer x", body, null, true)`: nobody can tell which argument is which, and every optional value needs a `null`.

---

## Structural

### Adapter
Wrap incompatible API to expected interface.

**Practical example (an old SMS vendor):** your code expects `interface SmsSender { void send(String phone, String text); }`, but the vendor's SDK has `LegacySmsApi.push(String msisdn, String body, int priority)`.

```java
class LegacySmsAdapter implements SmsSender {
  private final LegacySmsApi api = new LegacySmsApi();
  public void send(String phone, String text) { api.push("91" + phone, text, 1); }   // translate the call
}
```

The rest of the app keeps calling `smsSender.send(...)` and never sees the vendor's odd method.

### Decorator
Add behavior without subclass explosion (`InputStream` wrappers).

**Practical example (adding logging and retry to any gateway):**

```java
class LoggingGateway implements PaymentGateway {
  private final PaymentGateway inner;
  LoggingGateway(PaymentGateway inner) { this.inner = inner; }
  public String charge(long a) { System.out.println("charging " + a); return inner.charge(a); }
}
class RetryGateway implements PaymentGateway {
  private final PaymentGateway inner;
  RetryGateway(PaymentGateway inner) { this.inner = inner; }
  public String charge(long a) {
    try { return inner.charge(a); } catch (RuntimeException e) { return inner.charge(a); }   // one retry
  }
}
PaymentGateway g = new RetryGateway(new LoggingGateway(new Razorpay()));   // stack as needed
```

Each wrapper *is* a `PaymentGateway` and adds one behaviour. In the JDK, `new BufferedReader(new FileReader(file))` is the same idea.

### Facade
Simple entry over complex subsystem.

**Practical example (one "checkout" call):** `CheckoutFacade.placeOrder(cart, user)` internally calls inventory, pricing, coupon, payment and notification services in the right order. The mobile app's controller makes one call instead of five, and does not need to know the order of steps.

### Proxy
Control access (lazy load, security, Spring AOP proxies).

**Practical example (`@Transactional`):** when `OrderController` calls `orderService.place(...)`, it is really calling a Spring-generated proxy. The proxy starts a transaction, calls your real method, then commits or rolls back. That is also why calling `this.place(...)` from inside the same class skips the transaction: the call never goes through the proxy.

---

## Behavioral

### Strategy
Swap algorithm at runtime (payment methods).

**Practical example (delivery fee rules):**

```java
interface DeliveryFee { long fee(long cart); }
Map<String, DeliveryFee> plans = Map.of(
    "FREE",     cart -> 0,
    "STANDARD", cart -> cart >= 500 ? 0 : 30,
    "EXPRESS",  cart -> 60);
plans.get("STANDARD").fee(400);   // 30
plans.get("STANDARD").fee(600);   // 0
```

No `if (plan.equals(...))` chain in checkout. A new plan is one new entry.

### Observer
Publish-subscribe (listeners, event bus).

**Practical example (after an order is placed):** email, SMS, loyalty points and analytics all need to react. With Spring, `OrderService` publishes `new OrderPlacedEvent(orderId)` through `ApplicationEventPublisher`, and each module has an `@EventListener` method. `OrderService` does not know who listens, so adding "send a WhatsApp message" is one new listener.

### Template Method
Skeleton in parent; steps in child.

**Practical example (importing files):**

```java
abstract class Importer {
  final int run(String file) {                      // fixed steps, cannot be skipped
    List<String> rows = read(file);
    rows.removeIf(String::isBlank);
    return save(rows);
  }
  protected abstract List<String> read(String file);   // differs: CSV, Excel, JSON
  protected int save(List<String> rows) { return rows.size(); }
}
```

Every importer gets the same cleaning step, and only `read` differs. Spring's `JdbcTemplate` works the same way: it opens and closes the connection, and you supply the query and the row mapping.

### Command
Encapsulate request as object (undo queues).

**Practical example (undo in a document editor):** each action is an object with `execute()` and `undo()`. Typing pushes a `TypeCommand("hello")` onto a stack. Ctrl+Z pops it and calls `undo()`. The editor does not need to know what each action was, only that it can undo it.

---

## Map to SOLID

| Pattern | SOLID link |
|---------|------------|
| Strategy | OCP + DIP |
| Decorator | OCP |
| Factory | DIP |
| Facade | SRP for clients |

---

## Trick questions

**Q:** Singleton vs static class?  
**A:** Singleton is an object (can implement interface, lazy init). Static utility has no instance state.

**Practical example:** `PriceFormatter.format(499)` (a static utility) is fine because it has no state and no dependencies. A `CurrencyRates` singleton that loads rates from an API should be an object, so it can implement an interface and be replaced by a fake in tests.

**Q:** Spring bean scope vs Singleton pattern?  
**A:** Container-managed single instance ≠ classic Singleton class; usually prefer DI over hand-rolled Singleton.

**Practical example:** `@Service class OrderService` is one instance per Spring context, but a test can still create `new OrderService(fakeRepo)`. A hand-written `OrderService.getInstance()` cannot be replaced in a test without special tools.

**Q:** Decorator vs Inheritance?  
**A:** Decorator composes wrappers; more flexible at runtime.

**Practical example:** with inheritance, logging plus retry for two gateways needs `LoggingRazorpay`, `RetryRazorpay`, `LoggingRetryRazorpay` and the same three for Stripe. With decorators it is two wrapper classes that work for every gateway.

**Q:** Which pattern in `Collections.unmodifiableList`?  
**A:** Often discussed as Decorator / wrapper.

**Practical example:** `List<String> view = Collections.unmodifiableList(cartItems);` is still a `List`, so callers use it as before, but `view.add(...)` throws `UnsupportedOperationException`. The wrapper changes behaviour without a new subclass of `ArrayList`.

**Q:** MVC is a pattern?  
**A:** Architectural — know briefly for web interviews.

**Practical example:** in Spring MVC, `OrderController` (controller) receives `GET /orders/7`, asks `OrderService` for the order (model), and returns it as JSON or a Thymeleaf page (view).

Next: [Daily revision](03-dsa-and-interview/oops/daily-revision.md)
