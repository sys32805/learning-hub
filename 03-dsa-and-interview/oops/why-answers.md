# OOPs / Java — WHY answers (interviewer depth)

Definitions get you past screening. **Why** gets you the offer.

Template:

```text
Choice → Why → What goes wrong otherwise → Trade-off
```

Every answer below has a **practical example**: a real situation, a short piece of code, and what happens with and without the idea. The outputs shown were produced by running the code on JDK 25.0.3. Complete programs for every topic are on [OOPs examples you can run](03-dsa-and-interview/oops/examples.md).

---

## 1. Why encapsulation (private fields + methods)?

**Why:** Protect invariants (balance can’t go negative via direct field write). Change internal representation without breaking callers. Reduce misuse.

**Otherwise:** Any code can corrupt state; refactoring becomes dangerous.

**Practical example (Paytm-style wallet):** A refund service and a cashback service both change the wallet balance. With a public field, one bug sets it negative and nobody notices until the bank reconciliation fails.

```java
// Without encapsulation: any service can write the field
class WalletOpen { public long balance; }
WalletOpen w1 = new WalletOpen();
w1.balance = -500;                       // accepted silently

// With encapsulation: the rule lives in one place
class Wallet {
    private long balance;
    void debit(long paise) {
        if (paise > balance) throw new IllegalStateException("insufficient balance");
        balance -= paise;
    }
    void credit(long paise) { balance += paise; }
    long balance() { return balance; }
}
Wallet w2 = new Wallet();
w2.credit(300);
w2.debit(500);                           // IllegalStateException: insufficient balance
```

**What happens:** the open wallet ends at -500 and nothing complains. The encapsulated wallet refuses the bad debit at the exact line that caused it, and its balance stays 300. Later you can store the balance as `BigDecimal` instead of `long` and no caller changes, because they only call `debit` and `credit`.

---

## 2. Why abstraction (interface / abstract class)?

**Why:** Callers depend on **what** an API does, not **how**. Lets you swap implementations (UPI/Card) and test with fakes.

**Otherwise:** High coupling to concrete classes; hard to extend (Open/Closed).

**Practical example (switching payment provider):** The business moves from Razorpay to PayU because of lower fees.

```java
interface PaymentGateway { String charge(long paise); }
class Razorpay implements PaymentGateway { public String charge(long p) { return "razorpay:" + p; } }
class Payu     implements PaymentGateway { public String charge(long p) { return "payu:" + p; } }

class OrderService {
    private final PaymentGateway gateway;          // knows WHAT (charge), not HOW
    OrderService(PaymentGateway g) { gateway = g; }
    String placeOrder(long paise) { return gateway.charge(paise); }
}

new OrderService(new Razorpay()).placeOrder(49900);   // razorpay:49900
new OrderService(new Payu()).placeOrder(49900);       // payu:49900
```

**What happens:** the switch is one line where `OrderService` is created. `OrderService` and its tests do not change. If `OrderService` had called `new Razorpay()` inside, every place that creates orders would need editing, and a unit test would hit the real payment API.

---

## 3. Why inheritance — and why not overuse it?

**Why:** Real IS-A + shared behavior/polymorphism.

**Why prefer composition often:** Inheritance is tight coupling to parent; parent changes break children; wrong IS-A creates Liskov bugs (`Square extends Rectangle`).

**Trade-off:** Inheritance is fine for stable frameworks (e.g. small abstract base); composition for behavior you may swap.

**Practical example (bank accounts):** Savings and current accounts share deposit and balance logic, so inheritance fits: a savings account *is an* account.

```java
abstract class Account {
    private long balance;
    void deposit(long p) { balance += p; }
    long balance() { return balance; }
    abstract long monthlyInterest();
}
class Savings extends Account { long monthlyInterest() { return balance() / 100; } }
class Current extends Account { long monthlyInterest() { return 0; } }

Account s = new Savings(); s.deposit(100_000);
s.monthlyInterest();                 // 1000
```

**Where it goes wrong:** a team writes `class Employee extends ArrayList<Task>` to "reuse" list methods. Now any caller can call `employee.clear()` or `employee.add(0, task)` and bypass every rule about tasks, because an employee is not a list. The fix is `class Employee { private final List<Task> tasks = new ArrayList<>(); }`, which is composition.

---

## 4. Why polymorphism?

**Why:** Write code against a parent/interface and plug in new types without rewriting callers (`Payment.pay()`).

**Otherwise:** Giant `if-else` on type flags — violates OCP, error-prone.

**Practical example (order notifications):** A food app sends order updates by email and SMS. Marketing asks for WhatsApp.

```java
// Without polymorphism: every new channel edits this method
void notifyUser(String channel, String msg) {
    if (channel.equals("EMAIL")) sendEmail(msg);
    else if (channel.equals("SMS")) sendSms(msg);
    // add WhatsApp here, and in every other method that has the same if-chain
}

// With polymorphism: add a class, change nothing else
interface Notifier { String send(String msg); }
class EmailNotifier    implements Notifier { public String send(String m) { return "email: " + m; } }
class SmsNotifier      implements Notifier { public String send(String m) { return "sms: " + m; } }
class WhatsAppNotifier implements Notifier { public String send(String m) { return "whatsapp: " + m; } }

for (Notifier n : List.of(new EmailNotifier(), new SmsNotifier(), new WhatsAppNotifier()))
    System.out.println(n.send("order out for delivery"));
```

**Output:**

```text
email: order out for delivery
sms: order out for delivery
whatsapp: order out for delivery
```

**What happens:** WhatsApp is one new class. The loop never changed, so the email and SMS code that already worked cannot break.

---

## 5. Why override vs overload?

**Override why:** Runtime behavior by actual object type (dynamic dispatch) — core of polymorphism.

**Overload why:** Same intent, different parameters — compile-time convenience.

**Why interviewers ask:** Confusing them means you don’t understand when binding happens (compile vs runtime).

**Practical example (cab fare):** `fare` is overloaded for different inputs. `PremiumRide` overrides `baseFare`.

```java
class Ride {
    long baseFare() { return 50; }
    long fare(int km)              { return baseFare() + km * 10; }        // overload 1
    long fare(int km, boolean night) { return fare(km) * (night ? 2 : 1); } // overload 2
}
class PremiumRide extends Ride {
    @Override long baseFare() { return 150; }                              // override
}

Ride r = new PremiumRide();          // declared Ride, real object PremiumRide
r.fare(10);                          // 250  (overload chosen by the compiler, baseFare by the real object)
r.fare(10, true);                    // 500
new Ride().fare(10);                 // 150
```

**What happens:** the compiler picked `fare(int)` from the arguments. At run time the JVM ran `PremiumRide.baseFare()`, because the object is a premium ride, so the fare is 250 and not 150. Overloading is decided by the declared types of the arguments; overriding by the real object.

---

## 6. Why method hiding (static) is not overriding?

**Why static belongs to class, not instance.** There’s no runtime polymorphic dispatch for static methods.

**Why it matters:** Calling via parent reference uses parent static method — surprising bugs if you “override” static mentally.

**Practical example (logger):** A developer "overrides" a static `log` method in `AuditLogger` and expects audit logs.

```java
class Logger      { static String log(String m) { return "console: " + m; } }
class AuditLogger extends Logger { static String log(String m) { return "audit-db: " + m; } }

Logger ref = new AuditLogger();
ref.log("refund 500");               // console: refund 500   (declared type Logger decides)
AuditLogger.log("refund 500");       // audit-db: refund 500
```

**What happens:** the refund is written to the console, not the audit database, and an audit later finds it missing. Static methods are picked by the declared type at compile time. If behaviour must vary by object, make it an instance method.

---

## 7. Why `abstract class` vs `interface`?

**Why abstract class:** Shared state + partial implementation + single IS-A hierarchy.

**Why interface:** Capability contract; multiple inheritance of type; API evolution with `default` methods.

**Why Java forbids multiple class inheritance:** Diamond ambiguity for state/implementation.

**Practical example (report export):** Every report must log who exported it and when (shared state and fixed steps). Some reports can also be emailed, and some can be printed (capabilities).

```java
abstract class Report {                         // shared state + fixed steps
    private int exports = 0;
    final String export(String user) {          // template: same steps for every report
        exports++;
        return user + " exported " + title() + " (#" + exports + ")";
    }
    protected abstract String title();
}
interface Emailable  { default String email(String to) { return "mailed to " + to; } }
interface Printable  { default String print()          { return "sent to printer"; } }

class SalesReport extends Report implements Emailable, Printable {
    protected String title() { return "Sales Q3"; }
}

SalesReport r = new SalesReport();
r.export("asha");      // asha exported Sales Q3 (#1)
r.export("ravi");      // ravi exported Sales Q3 (#2)
r.email("cfo@co.in");  // mailed to cfo@co.in
```

**What happens:** the counter `exports` needs an abstract class, because an interface cannot hold instance fields. Email and print are interfaces, because one report can have both, and a class can extend only one parent.

---

## 8. Why prefer interface + composition in modern design?

**Why:** Multiple behaviors, weaker coupling, easier testing, aligns with DIP/SOLID.

**Practical example (OTP sender):** A login service sends an OTP. Today it is SMS. Tomorrow some users want email, and tests must not send real messages.

```java
interface OtpSender { String send(String user, String otp); }
class SmsOtp   implements OtpSender { public String send(String u, String o) { return "sms " + o + " to " + u; } }
class EmailOtp implements OtpSender { public String send(String u, String o) { return "email " + o + " to " + u; } }
class FakeOtp  implements OtpSender {           // test double: remembers what was sent
    String last;
    public String send(String u, String o) { last = o; return "fake"; }
}

class LoginService {
    private final OtpSender sender;             // HAS-A sender, chosen from outside
    LoginService(OtpSender s) { sender = s; }
    String startLogin(String user) { return sender.send(user, "4821"); }
}

new LoginService(new SmsOtp()).startLogin("asha");     // sms 4821 to asha
FakeOtp fake = new FakeOtp();
new LoginService(fake).startLogin("asha");
fake.last;                                              // "4821", checked in a unit test
```

**What happens:** `LoginService` works with any sender. A test passes `FakeOtp` and checks the OTP without sending an SMS. If `LoginService extends SmsSender`, it could never use email, and every test would send a real SMS.

---

## 9. Why `equals` and `hashCode` together?

**Why:** Hash structures (`HashMap`/`HashSet`) use hash buckets then `equals`. Break the contract → lost entries / duplicates.

**Why both?** Equal objects must have equal hashCodes; hashCode alone doesn’t define equality.

**Practical example (preventing duplicate coupon use):** A set stores which users already used a coupon. The `User` class overrides `equals` by email but forgets `hashCode`.

```java
class User {
    final String email;
    User(String e) { email = e; }
    @Override public boolean equals(Object o) { return o instanceof User u && u.email.equals(email); }
    // hashCode NOT overridden
}

Set<User> usedCoupon = new HashSet<>();
usedCoupon.add(new User("asha@mail.com"));
usedCoupon.contains(new User("asha@mail.com"));   // false  -> Asha can use the coupon again
usedCoupon.add(new User("asha@mail.com"));
usedCoupon.size();                                  // 2

// Fix: add @Override public int hashCode() { return email.hashCode(); }
// contains(...) -> true, size() -> 1
```

**What happens:** without `hashCode`, the two "equal" users get different hash codes, land in different buckets, and the set never compares them. Asha gets the discount twice. A `record User(String email)` generates both methods correctly.

---

## 10. Why is `String` immutable?

**Why:**
- Safe sharing / thread-safety  
- String pool reuse  
- Security (URLs, class names, network)  
- Cached `hashCode`  

**Otherwise:** One mutable shared string could corrupt keys in maps and create security holes.

**Practical example (file download check):** A service checks that a requested path is inside `/public/` and then opens it.

```java
String path = request.getPath();                  // "/public/report.pdf"
if (!path.startsWith("/public/")) throw new SecurityException("blocked");
openFile(path);                                   // safe: path cannot change after the check

String a = "upi";
String b = a.toUpperCase();
System.out.println(a + " " + b);                  // upi UPI  (a is unchanged)
```

**What happens:** because a `String` cannot change, the value that passed the check is exactly the value that is opened. If strings were mutable, another thread holding the same object could change it to `/etc/passwd` between the check and `openFile`. The same rule keeps `HashMap<String, ...>` keys valid: a key's text, and so its hash, never changes after it is stored.

---

## 11. Why `StringBuilder` over `String` concat in loops?

**Why:** Each `String +` may create new objects (immutable). Builder mutates a buffer → far fewer allocations.

**Why `StringBuffer` rarer now:** Thread-safe sync cost; most builders are local to one thread → `StringBuilder`.

**Practical example (building a CSV export of 50,000 orders):**

```java
// Slow: every += copies the whole string built so far
String csv = "";
for (Order o : orders) csv += o.id() + "," + o.amount() + "\n";

// Fast: one growing buffer
StringBuilder sb = new StringBuilder();
for (Order o : orders) sb.append(o.id()).append(',').append(o.amount()).append('\n');
String result = sb.toString();
```

**What happens:** on JDK 25.0.3 with 50,000 short lines, the `+=` loop took about 2.8 seconds and the `StringBuilder` loop about 7 milliseconds on the same machine (timings vary by machine; the gap is what matters). The `+=` version copies all the text so far on every iteration, so its cost grows with the square of the number of lines.

---

## 12. Why immutability for value objects (`Money`, `UserId`)?

**Why:** Thread-safe sharing, safer as map keys, fewer side effects, easier reasoning.

**Trade-off:** More objects on updates (copy) — usually fine for small values.

**Practical example (cart total):** A cart and a discount calculator share the same `Money` object for the item price.

```java
// Mutable: the discount code changes the price for everyone holding it
class MutableMoney { long paise; MutableMoney(long p) { paise = p; } void minus(long p) { paise -= p; } }
MutableMoney price = new MutableMoney(1000);
MutableMoney shown = price;              // the product page shows the same object
price.minus(200);                        // discount applied for one user's cart
shown.paise;                             // 800  -> every user now sees the discounted price

// Immutable: a change returns a new object
record Money(long paise) { Money minus(long p) { return new Money(paise - p); } }
Money base = new Money(1000);
Money discounted = base.minus(200);
base.paise();                            // 1000 (unchanged)
discounted.paise();                      // 800
```

**What happens:** with the mutable class, one user's discount leaks to every place that shares the object. With the immutable record, the original price stays 1000 and only that cart holds the 800 object.

---

## 13. Why composition over inheritance (GoF advice)?

**Why:** HAS-A lets you replace parts at runtime; avoids exposing parent API; reduces fragile base class problem.

**Example why `Stack extends Vector` was bad historically:** Stack users got irrelevant Vector methods.

**Practical example (`Stack` breaking its own rule):** a stack should only allow push and pop at the top.

```java
Stack<String> undo = new Stack<>();
undo.push("type A");
undo.push("type B");
undo.add(0, "sneaky");              // allowed: Stack inherited Vector.add(index, item)
undo.remove(1);                     // allowed: removes from the middle
System.out.println(undo);           // [sneaky, type B]

Deque<String> better = new ArrayDeque<>();   // the recommended stack, with no index methods
better.push("type A");
better.push("type B");
System.out.println(better.pop());   // type B
```

**What happens:** because `Stack` *inherits* from `Vector`, every list method leaks into it, and callers can break the "top only" rule. A class that *holds* a list and exposes only `push`, `pop` and `peek` cannot be misused that way. That is why `ArrayDeque` is recommended over `Stack`.

---

## 14. Why SOLID (especially SRP / OCP / DIP)?

**Why SRP:** One reason to change → fewer merge conflicts, clearer tests.

**Why OCP:** Add behavior via new classes, not editing stable code → fewer regressions.

**Why DIP:** Depend on abstractions → swap DB/mail implementations; test with mocks.

**Why not blindly:** Too many tiny classes can hurt navigation — balance with team taste.

**Practical example (invoice service):**

```java
// Before: one class with three reasons to change
class InvoiceService {
    long total(Order o) { /* tax rules */ return o.amount() * 118 / 100; }
    String pdf(Order o) { /* layout */ return "PDF..."; }
    void email(Order o) { /* SMTP host, port, login */ }
}

// After: one reason to change each, and the service depends on an interface
class TaxCalculator    { long total(Order o) { return o.amount() * 118 / 100; } }   // SRP: tax team
class InvoicePdf       { String render(Order o, long total) { return "PDF " + total; } }   // SRP: design team
interface InvoiceSender { void send(String pdf); }                                 // DIP: abstraction
class EmailSender implements InvoiceSender { public void send(String pdf) { /* SMTP */ } }
class WhatsAppSender implements InvoiceSender { public void send(String pdf) { /* API */ } }  // OCP: new class only
```

**What happens:** when GST changes from 18 % to 12 %, only `TaxCalculator` and its tests change. The PDF designer and the email code are untouched, so a tax change cannot break the PDF layout. Sending invoices on WhatsApp is a new class, with no edit to working code.

---

## 15. Why checked vs unchecked exceptions?

**Why checked:** Force callers to confront recoverable conditions (I/O).

**Why unchecked:** Programming bugs (NPE, illegal state) — don’t force noisy `throws` everywhere.

**Why Spring often uses unchecked:** Cleaner service APIs; global handlers translate to HTTP.

**Practical example (payment declined vs bug):**

```java
// Checked: a declined card is a normal business outcome, the caller must decide what to do
class PaymentDeclinedException extends Exception {
    PaymentDeclinedException(String m) { super(m); }
}
void charge(long paise) throws PaymentDeclinedException {
    if (paise > 10_000) throw new PaymentDeclinedException("limit exceeded");
}

try {
    charge(50_000);
} catch (PaymentDeclinedException e) {
    System.out.println("Show user: try another card (" + e.getMessage() + ")");
}

// Unchecked: a bug in our code, no caller can "handle" it sensibly
void applyCoupon(String code) {
    if (code == null) throw new IllegalArgumentException("coupon code is required");
}
```

**What happens:** the compiler refuses to compile a call to `charge` that neither catches nor declares `PaymentDeclinedException`, so nobody forgets the "card declined" screen. The `IllegalArgumentException` needs no `throws`: it signals a bug, and a global handler turns it into an HTTP 400. In Spring, a checked exception thrown from a `@Transactional` method commits by default and an unchecked one rolls back.

---

## 16. Why `try-with-resources`?

**Why:** Guaranteed close of `AutoCloseable` even on exceptions; avoids resource leaks; suppresses secondary close exceptions correctly.

**Practical example (database connections):** A report endpoint opens a connection and the query throws.

```java
// Leak: if the query throws, close() never runs
Connection c = dataSource.getConnection();
runQuery(c);              // throws SQLException
c.close();                // skipped

// Safe: closed on success and on failure
try (Connection c2 = dataSource.getConnection()) {
    runQuery(c2);
}                         // c2.close() runs here even if runQuery throws
```

**What happens:** with the first version, every failed query leaks one connection. A pool of 10 connections is empty after 10 failures, and every later request waits and times out ("Connection is not available, request timed out"). With try-with-resources the connection always goes back to the pool. The demo in [examples](03-dsa-and-interview/oops/examples.md?id=_16-exceptions-custom-checked-exception-and-try-with-resources) shows the close order.

---

## 17. Why generics?

**Why:** Compile-time type safety; remove casts; clearer APIs (`List<User>` not raw `List`).

**Why erasure exists:** Backward compatibility with pre-generic JVM bytecode — explains runtime limitations (`new T()`).

**Practical example (a list of order ids):**

```java
// Without generics: the mistake compiles and fails later, somewhere else
List ids = new ArrayList();
ids.add("ORD-1");
ids.add(42);                          // someone adds an int by mistake: accepted
String first = (String) ids.get(1);   // ClassCastException at run time

// With generics: the mistake does not compile
List<String> orderIds = new ArrayList<>();
orderIds.add("ORD-1");
// orderIds.add(42);                  // compile error: int cannot be converted to String
String id = orderIds.get(0);          // no cast needed
```

**What happens:** without generics, the bug appears in production at the line that *reads* the list, far from the line that added the wrong value. With `List<String>`, the compiler stops it at the line that caused it.

---

## 18. Why `Optional` as return type (not fields everywhere)?

**Why:** Makes “maybe missing” explicit at API boundary; reduces silent NPEs.

**Why not for fields/parameters always?** Noisy; not serializable-friendly; misuse as substitute for good domain modeling.

**Practical example (finding a user by phone number):**

```java
// Returns null: the caller can forget the check
User findByPhoneOld(String phone) { return null; }        // not found
findByPhoneOld("999").name();                              // NullPointerException

// Returns Optional: the type says "may be missing"
Optional<User> findByPhone(String phone) { return Optional.empty(); }
String name = findByPhone("999").map(User::name).orElse("Guest");   // "Guest"
User u = findByPhone("999")
        .orElseThrow(() -> new IllegalArgumentException("no user for 999"));   // clear error
```

**What happens:** the `null` version crashes with a bare `NullPointerException` in some unrelated line. The `Optional` version makes the caller choose a default or a clear error at the call site. Do not put `Optional` in entity fields or method parameters: use `null` checks or overloads there.

---

## 19. Why streams carefully?

**Why:** Expressive data pipelines for transforms/filters.

**Why not always:** Debugging harder; overkill for simple loops; parallel streams can hurt if misused.

**Practical example (today's revenue from paid orders):**

```java
record Order(String id, String status, long paise) { }
List<Order> orders = List.of(
    new Order("O1", "PAID", 50_000), new Order("O2", "CANCELLED", 20_000), new Order("O3", "PAID", 30_000));

long revenue = orders.stream()
        .filter(o -> o.status().equals("PAID"))
        .mapToLong(Order::paise)
        .sum();                                     // 80000

Map<String, Long> byStatus = orders.stream()
        .collect(Collectors.groupingBy(Order::status, Collectors.counting()));   // {CANCELLED=1, PAID=2}
```

**Where it goes wrong:** `orders.parallelStream().map(o -> paymentApi.status(o.id()))` makes slow network calls on the shared common pool, which has about one thread per CPU core. Under load, every other parallel stream in the application waits. And `Collectors.toMap(Order::status, Order::id)` throws `IllegalStateException: Duplicate key PAID (attempted merging values O1 and O3)`, because two orders share the key. Pass a merge function, such as `(x, y) -> x + "," + y`.

---

## 20. Why multithreading — and why it’s hard?

**Why:** Throughput on multi-core; keep UI/server responsive.

**Why hard:** Race conditions, visibility, deadlocks. Prefer high-level tools (`ExecutorService`, concurrent collections, `@Transactional` boundaries) over hand-rolled sync.

**Practical example (checkout page calls three services):** stock, price and fraud each take about 300 ms.

```java
ExecutorService pool = Executors.newFixedThreadPool(3);
Future<Boolean> stock = pool.submit(() -> inventory.check(cart));   // all three start at once
Future<Long>    price = pool.submit(() -> pricing.total(cart));
Future<Boolean> fraud = pool.submit(() -> risk.ok(user));
boolean ok = stock.get() && fraud.get();
long total = price.get();
```

**What happens:** one after another the page takes about 900 ms. In parallel it takes about 300 ms, the time of the slowest call. **Why it is hard:** if the three tasks also update one shared `int` counter, updates are lost. Four threads each adding 100,000 to a plain `int` gave totals well below 400,000 in our run (see [the counter example](03-dsa-and-interview/oops/examples.md?id=_19-multithreading-lost-updates-on-a-shared-counter)).

---

## 21. Why `synchronized` / locks?

**Why:** Mutual exclusion for shared mutable state + memory visibility guarantees.

**Why not synchronize everything?** Contention kills performance; better design = less shared mutability.

**Practical example (last seat on a flight):** two users click "Book" on the last seat at the same moment.

```java
class Flight {
    private int seatsLeft = 1;

    boolean bookUnsafe() {                      // two threads can both see seatsLeft == 1
        if (seatsLeft > 0) { seatsLeft--; return true; }
        return false;
    }

    synchronized boolean bookSafe() {           // one thread at a time checks and books
        if (seatsLeft > 0) { seatsLeft--; return true; }
        return false;
    }
}
```

**What happens:** with `bookUnsafe`, both threads can pass the check before either decrements, so both users get a confirmation for one seat and `seatsLeft` ends at -1. With `bookSafe`, the second thread waits until the first finishes, sees 0 and gets `false`. Locking every method of a busy service would make all users queue on one lock, so lock only the small block that touches shared state, or avoid sharing it.

---

## 22. Why immutability helps concurrency?

**Why:** No writes → no races. Share freely across threads.

**Practical example (app configuration read by every request):**

```java
record AppConfig(String currency, int maxItemsPerOrder, List<String> allowedCities) {
    AppConfig { allowedCities = List.copyOf(allowedCities); }   // deep enough: nothing can change
}

static volatile AppConfig config = new AppConfig("INR", 20, List.of("Pune", "Delhi"));

// any request thread, no lock needed:
if (cart.size() > config.maxItemsPerOrder()) reject();

// an admin reload replaces the whole object in one step:
config = new AppConfig("INR", 25, List.of("Pune", "Delhi", "Mumbai"));
```

**What happens:** request threads read `config` without any lock, because nobody can change an `AppConfig` after it is built. A reload swaps in a new object, and `volatile` makes the new reference visible to all threads. A thread sees either the old complete config or the new complete config, never half of each. With a mutable config object and setters, a thread could read the new limit with the old city list.

---

## 23. Why design patterns (Factory, Strategy, Singleton)?

**Why Factory:** Hide creation complexity; return abstractions.

**Why Strategy:** Swap algorithms without conditionals (OCP).

**Why Singleton (carefully):** One instance for true shared resource — but prefer DI container scope over hand-rolled singleton in Spring apps.

**Why interviewer asks:** To see if you know **when**, not just UML.

**Practical example (delivery charges in a grocery app):**

```java
interface DeliveryFee { long fee(long cartPaise); }                         // Strategy

class DeliveryFees {                                                        // Factory
    static DeliveryFee forPlan(String plan) {
        return switch (plan) {
            case "FREE_MEMBER" -> cart -> 0;
            case "STANDARD"    -> cart -> cart >= 50_000 ? 0 : 3_000;      // free above ₹500
            case "EXPRESS"     -> cart -> 6_000;
            default -> throw new IllegalArgumentException("unknown plan: " + plan);
        };
    }
}

DeliveryFees.forPlan("STANDARD").fee(40_000);     // 3000
DeliveryFees.forPlan("STANDARD").fee(60_000);     // 0
DeliveryFees.forPlan("EXPRESS").fee(60_000);      // 6000

enum AppClock { INSTANCE; long now() { return System.currentTimeMillis(); } }   // Singleton, enum form
```

**What happens:** checkout calls `forPlan(user.plan()).fee(total)` and never contains an `if` on plan names. A new "NIGHT" plan is one new `case`, in one place. In a Spring app the same strategies would be beans, and Spring keeps one instance of each without a hand-written singleton.

---

## 24. Why Liskov Substitution matters?

**Why:** Polymorphism only works if subtypes don’t break parent contracts. Violations cause subtle bugs when code accepts parent type.

**Practical example (read-only list passed to a method that adds):**

```java
List<String> cities = List.of("Pune", "Delhi");      // immutable List

void addDefaultCity(List<String> list) { list.add("Mumbai"); }

addDefaultCity(new ArrayList<>(cities));   // works
addDefaultCity(cities);                    // UnsupportedOperationException
```

**What happens:** the method accepts any `List`, but the immutable list does not keep the `add` promise, so the code fails only at run time, and only for some callers. The classic version is `Square extends Rectangle`: code that sets width 5 and height 4 expects area 20 and gets 16 from a square (see [the SOLID example](03-dsa-and-interview/oops/examples.md?id=_17-solid-open-closed-dependency-inversion-and-liskov)). The rule: a subtype must work everywhere the parent type is accepted.

---

## 25. Why markers like `Serializable` exist?

**Why historically:** Tag capabilities. Modern Java prefers explicit interfaces with methods; markers still appear in legacy APIs.

**Practical example (saving an object to a file):**

```java
class Session implements Serializable {               // marker: no methods, only a permission tag
    private static final long serialVersionUID = 1L;   // version, so old files still load
    String user = "asha";
}
class Cart { String item = "pizza"; }                  // not marked

try (var out = new ObjectOutputStream(new ByteArrayOutputStream())) {
    out.writeObject(new Session());                    // works
    out.writeObject(new Cart());                       // java.io.NotSerializableException: Cart
}
```

**What happens:** Java's serialisation checks `instanceof Serializable` before writing, so the empty interface acts as an opt-in switch. Without `serialVersionUID`, adding a field later can make old saved data fail with `InvalidClassException`. Today most systems use JSON instead, and annotations (such as `@Entity`) carry this kind of metadata.

---

## Oral drill (say WHY only)

1. Why encapsulation?  
2. Why interface over abstract class (typical case)?  
3. Why composition over inheritance?  
4. Why equals/hashCode contract?  
5. Why String immutable?  
6. Why constructor injection in Spring (link to OOPs)?  
7. Why immutability for concurrency?  
8. Why Strategy pattern?

For each, say the WHY in one sentence, then the practical example from this page in one more sentence.

Next: [Spring WHY answers](05-spring-boot/interview/why-answers.md)

**Go deeper:** these answers stop at one level. For three levels with examples and interviewer follow-ups, see [OOPs, three levels of why](13-senior-lab/oops-why.md). The chain index there maps each answer on this page to its chain (C01 to C35). Items 20 and 21 (multithreading, `synchronized`) go to [C35 threads, locks and pools](13-senior-lab/oops-why-memory-threads.md) and C30.
