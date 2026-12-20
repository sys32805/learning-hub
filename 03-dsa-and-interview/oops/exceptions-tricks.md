# Exception handling — trick questions

**Full Q&A dump:** [02-exception-handling.md](03-dsa-and-interview/oops/02-exception-handling.md)

**Level:** TCS → Product  
**Examples you can run:** [16. Exceptions](03-dsa-and-interview/oops/examples.md?id=_16-exceptions-custom-checked-exception-and-try-with-resources), with real output.

---

## Hierarchy (say this cleanly)

```
Throwable
├── Error          (JVM — OutOfMemoryError, StackOverflowError)
└── Exception
    ├── checked    (IOException, SQLException — must handle/declare)
    └── RuntimeException (unchecked — NPE, AIOOBE, IllegalArgument…)
```

**Practical example (one of each in a payment service):**

| Situation | Type | What the code does |
|-----------|------|--------------------|
| The bank's API times out | checked (`IOException`) | Retry, or tell the user "try again" |
| The card is declined | checked, your own (`PaymentDeclinedException`) | Show "use another card" |
| `amount` is negative because of a bug | unchecked (`IllegalArgumentException`) | Fail fast, fix the bug, return HTTP 400 |
| The JVM runs out of heap | `Error` (`OutOfMemoryError`) | Do not catch it: let the process restart, then read the heap dump |

---

## Keywords

| Keyword | Role |
|---------|------|
| `try` | risky code |
| `catch` | handle |
| `finally` | always (almost) |
| `throw` | create/throw exception object |
| `throws` | declare checked exceptions on method |

**Practical example (all five in one payment call):**

```java
class PaymentDeclinedException extends Exception {
  PaymentDeclinedException(String msg) { super(msg); }
}

String charge(long amount) throws PaymentDeclinedException {          // throws: warns every caller
  if (amount > 10_000) throw new PaymentDeclinedException("limit exceeded");   // throw: raise it
  return "charged " + amount;
}

String checkout(long amount) {
  try {                                                               // try: the risky call
    return charge(amount);
  } catch (PaymentDeclinedException e) {                              // catch: decide what it means
    return "declined: " + e.getMessage();
  } finally {                                                         // finally: always runs
    System.out.println("payment attempt logged");
  }
}

checkout(500);      // prints "payment attempt logged", returns "charged 500"
checkout(50_000);   // prints "payment attempt logged", returns "declined: limit exceeded"
```

---

## Trick questions

**Q:** Does `finally` always run?  
**A:** Almost — not if JVM exits (`System.exit`), or thread killed, or crash before reaching it.

**Practical example:** a batch job calls `System.exit(1)` inside `try` when a file is missing. The `finally` that was supposed to release a distributed lock never runs, and the next night's job cannot start because the lock is still held. Release locks with a timeout (a lease), not only in `finally`.

**Q:** `return` in `try` and `finally`?  
**A:** `finally` runs before method returns; `return` in `finally` **overrides** try’s return (bad practice).

**Practical example:**

```java
String save() {
  try {
    throw new IllegalStateException("database down");
  } finally {
    return "saved";            // swallows the exception
  }
}
save();                        // returns "saved": the caller never learns the database was down
```

**Q:** Multiple catch order?  
**A:** Child before parent. `catch (Exception)` then `catch (IOException)` → compile error.

**Practical example:** catch `FileNotFoundException` first to show "upload the file again", then `IOException` for "disk error, try later". The other order does not compile, because the specific case could never be reached.

**Q:** Can constructor throw exceptions?  
**A:** Yes. Checked must be declared with `throws`.

**Practical example:** `new Email("asha")` throws `IllegalArgumentException("invalid email: asha")` from the constructor, so an invalid `Email` object can never exist. A constructor that opens a file can declare `throws IOException`.

**Q:** `throw` vs `throws`?  
**A:** `throw` = action. `throws` = method declaration.

**Practical example:** in `charge` above, `throws PaymentDeclinedException` on the method line is the warning label, and `throw new PaymentDeclinedException(...)` inside is the moment it happens.

**Q:** Checked vs unchecked — when to use which in APIs?  
**A:** Recoverable / force caller to decide → checked. Programming bugs → unchecked.

**Practical example:** "card declined" is checked: every caller must decide what to show. "Amount is negative" is unchecked: it is a bug in the caller, and the right response is to fix the code, not to write a `catch`. In Spring, also remember that `@Transactional` rolls back on unchecked exceptions and commits on checked ones by default, unless you add `rollbackFor`.

**Q:** Why prefer try-with-resources?  
**A:** Auto-closes `AutoCloseable`; suppresses secondary exceptions properly (Java 7+).

**Practical example:** a report endpoint opens a JDBC connection, and the query throws. Without try-with-resources the connection is never returned to the pool. After 10 failures a pool of 10 is empty, and every request waits and times out. `try (Connection c = ds.getConnection()) { ... }` returns it every time.

**Q:** Can we catch `Error`?  
**A:** Technically yes — almost never should.

**Practical example:** catching `OutOfMemoryError` and continuing leaves the service half-broken: some caches are partly filled and threads may have died. It is better to let the JVM exit (with `-XX:+HeapDumpOnOutOfMemoryError` set), let Kubernetes restart it, and find the leak in the dump.

**Q:** Custom exception — extend what?  
**A:** Business recoverable → `Exception`. Programming failure → `RuntimeException`.

**Practical example:** `class InsufficientBalanceException extends Exception` (the user can add money and retry). `class OrderStateCorruptedException extends RuntimeException` (our code has a bug).

**Q:** `printStackTrace` in production?  
**A:** Prefer logger; don’t swallow empty catch.

**Practical example:** `catch (Exception e) { }` around the "send invoice email" call means customers stop getting invoices and nobody knows for weeks. `log.error("invoice email failed for order {}", orderId, e);` puts the order id and the stack trace in the central logs, where an alert can fire.

```java
try (FileReader fr = new FileReader("a.txt")) {
  // use
} catch (IOException e) {
  throw new IllegalStateException("read failed", e); // keep cause
}
```

**Practical example (keep the cause):** `throw new IllegalStateException("could not load price list " + file, e);` keeps the original `FileNotFoundException` as the cause, so the log shows both "could not load price list prices.csv" and the real reason underneath. `throw new IllegalStateException("read failed")` without `e` throws away the real reason.

Next: [Multithreading tricks](03-dsa-and-interview/oops/multithreading-tricks.md)
